import {
  logEvent,
  setAnalyticsCollectionEnabled,
  setDefaultEventParameters,
  setUserProperties,
  type Analytics,
} from "firebase/analytics";

import { ANALYTICS_SITE_HOST, analyticsIds, LARGE_LAYOUT_MIN_WIDTH } from "./constants";
import { getAnalyticsInstance } from "./firebase";
import type { Language } from "./i18n";

/**
 * Firebase Analytics tracker for the editor. Ported from the Flutter
 * `QuickQrAnalyticsTracker`: event names, parameter names, user properties and
 * sanitisation rules are unchanged so existing GA4 reports keep working.
 */

export type QuickQrLayout = "large" | "small";
export type QuickQrStep = "input" | "customize" | "download";
export type LifecycleState = "resumed" | "hidden";

type ParamValue = string | number | boolean | null | undefined;
export type Snapshot = Record<string, ParamValue>;
type Params = Record<string, ParamValue>;

const INVALID_KEY_CHARS = /[^a-zA-Z0-9_]/g;
const isDev = process.env.NODE_ENV !== "production";

function truncate(value: string, maxLength: number): string {
  return value.length <= maxLength ? value : value.slice(0, maxLength);
}

function normalizeValue(value: ParamValue): string | number | null {
  if (value == null) return null;
  if (typeof value === "boolean") return value ? 1 : 0;
  if (typeof value === "number") return value;
  return truncate(String(value), 100);
}

function sanitizeParameters(params: Params): Record<string, string | number> {
  const sanitized: Record<string, string | number> = {};
  for (const [key, value] of Object.entries(params)) {
    const normalized = normalizeValue(value);
    if (normalized == null) continue;

    let sanitizedKey = key.replace(INVALID_KEY_CHARS, "_");
    if (!sanitizedKey || !/^[A-Za-z]/.test(sanitizedKey)) {
      sanitizedKey = `p_${sanitizedKey}`;
    }
    sanitized[truncate(sanitizedKey, 40)] = normalized;
  }
  return sanitized;
}

function viewportBucket(): string {
  const width = window.innerWidth;
  if (width < 600) return "mobile";
  if (width < 1024) return "tablet";
  if (width < 1440) return "desktop";
  return "wide_desktop";
}

function viewportOrientation(): string {
  return window.innerWidth >= window.innerHeight ? "landscape" : "portrait";
}

export function currentLayout(): QuickQrLayout {
  if (typeof window === "undefined") return "large";
  return window.innerWidth > LARGE_LAYOUT_MIN_WIDTH ? "large" : "small";
}

function debugLog(message: string, error: unknown) {
  if (isDev) console.debug(message, error);
}

export class QuickQrAnalyticsTracker {
  layout: QuickQrLayout;

  private configurePromise: Promise<void> | null = null;
  private lastStep: QuickQrStep | null = null;
  private lastScreenName: string | null = null;

  constructor(layout: QuickQrLayout) {
    this.layout = layout;
  }

  setLayout(layout: QuickQrLayout) {
    this.layout = layout;
  }

  initialize(language: Language): Promise<void> {
    this.configurePromise ??= this.configure(language);
    return this.configurePromise;
  }

  private async configure(language: Language): Promise<void> {
    const analytics = await getAnalyticsInstance();
    if (!analytics) return;

    try {
      setAnalyticsCollectionEnabled(analytics, true);
      setDefaultEventParameters({
        platform_id: analyticsIds.platformId,
        platform_name: analyticsIds.platformName,
        tool_id: analyticsIds.toolId,
        analytics_schema: analyticsIds.schemaVersion,
      });
      this.setUserProperties(analytics, {
        platform_id: analyticsIds.platformId,
        tool_id: analyticsIds.toolId,
        layout_type: this.layout,
        lang_code: language,
        editor_step: "input",
        qr_ready: "no",
        qr_input_type: "empty",
        support_seen: "no",
      });

      this.logStepScreenView(analytics, "input", language, {
        data_type: "empty",
        data_length: 0,
        qr_ready: false,
      });
      this.logEvent(analytics, "free_qr_session_start", {
        layout: this.layout,
        language,
        tool_name: analyticsIds.toolName,
        site_domain: ANALYTICS_SITE_HOST,
        device_platform: "web",
        runtime: isDev ? "debug" : "release",
        viewport_bucket: viewportBucket(),
        viewport_orientation: viewportOrientation(),
      });
    } catch (error) {
      debugLog("Analytics initialization failed", error);
    }
  }

  /** Waits for configuration, then runs `fn` with the analytics instance (if available). */
  private async run(
    language: Language,
    fn: (analytics: Analytics) => void,
  ): Promise<void> {
    await this.initialize(language);
    const analytics = await getAnalyticsInstance();
    if (analytics) fn(analytics);
  }

  trackLifecycle(state: LifecycleState, language: Language, snapshot: Snapshot) {
    return this.run(language, (a) =>
      this.logEditorEvent(a, "free_qr_lifecycle", snapshot, {
        language,
        lifecycle_state: state,
      }),
    );
  }

  trackStepView(step: QuickQrStep, language: Language, snapshot: Snapshot) {
    return this.run(language, (a) => {
      if (this.lastStep === step) return;
      this.lastStep = step;

      this.setUserProperties(a, { editor_step: step });
      this.setSnapshotUserProperties(a, snapshot);
      this.logStepScreenView(a, step, language, snapshot);
      this.logEditorEvent(a, "free_qr_step_view", snapshot, { language, step });
    });
  }

  trackLanguageToggle(language: Language, previousLanguage: Language, snapshot: Snapshot) {
    return this.run(language, (a) => {
      this.setUserProperties(a, { lang_code: language });
      this.logEditorEvent(a, "free_qr_language_change", snapshot, {
        language,
        previous_language: previousLanguage,
      });
    });
  }

  trackInputStarted(language: Language, inputType: string, draftLength: number) {
    return this.run(language, (a) => {
      this.setUserProperties(a, { qr_input_type: inputType });
      this.logEvent(a, "free_qr_input_start", {
        layout: this.layout,
        language,
        draft_type: inputType,
        draft_length: draftLength,
      });
    });
  }

  trackInputCleared(language: Language) {
    return this.run(language, (a) => {
      this.setUserProperties(a, { qr_input_type: "empty" });
      this.logEvent(a, "free_qr_input_clear", { layout: this.layout, language });
    });
  }

  trackInputSubmitted(
    language: Language,
    inputSource: string,
    status: string,
    snapshot: Snapshot,
  ) {
    return this.run(language, (a) =>
      this.logEditorEvent(a, "free_qr_input_submit", snapshot, {
        language,
        input_source: inputSource,
        status,
      }),
    );
  }

  trackQrGenerated(language: Language, inputSource: string, snapshot: Snapshot) {
    return this.run(language, (a) => {
      this.setSnapshotUserProperties(a, snapshot);
      this.logEditorEvent(a, "free_qr_generate", snapshot, {
        language,
        input_source: inputSource,
      });
    });
  }

  trackCustomization(
    language: Language,
    control: string,
    action: string,
    snapshot: Snapshot,
  ) {
    return this.run(language, (a) => {
      this.setSnapshotUserProperties(a, snapshot);
      this.logEditorEvent(a, "free_qr_customize", snapshot, { language, control, action });
    });
  }

  trackReset(language: Language, phase: "requested" | "confirmed", snapshot: Snapshot) {
    return this.run(language, (a) => {
      if (phase === "confirmed") {
        this.setUserProperties(a, {
          qr_ready: "no",
          editor_step: "input",
          qr_input_type: "empty",
          has_image: "no",
          has_caption: "no",
        });
      }
      this.logEditorEvent(a, "free_qr_reset", snapshot, { language, phase });
    });
  }

  trackDownload(
    language: Language,
    status: "attempt" | "success" | "failure",
    snapshot: Snapshot,
    fileName: string,
    errorText?: string,
  ) {
    return this.run(language, (a) => {
      this.setSnapshotUserProperties(a, snapshot);
      this.logEditorEvent(a, "free_qr_download", snapshot, {
        language,
        status,
        file_type: "png",
        file_name: fileName,
        error_text: errorText || undefined,
      });
    });
  }

  trackSupportAction(language: Language, action: string, snapshot: Snapshot) {
    return this.run(language, (a) => {
      if (action === "shown" || action === "stripe_loaded") {
        this.setUserProperties(a, { support_seen: "yes" });
      }
      this.logEditorEvent(a, "free_qr_support", snapshot, { language, action });
    });
  }

  trackOutboundClick(
    language: Language,
    destination: string,
    href: string,
    snapshot: Snapshot,
  ) {
    return this.run(language, (a) => {
      let scheme = "";
      let host = "";
      try {
        const url = new URL(href);
        scheme = url.protocol.replace(/:$/, "");
        host = url.host || url.pathname;
      } catch {
        // Leave scheme/host empty for unparsable links.
      }
      this.logEditorEvent(a, "free_qr_outbound", snapshot, {
        language,
        destination,
        launch_ok: true,
        link_scheme: scheme,
        link_host: host,
      });
    });
  }

  // ---- internals -----------------------------------------------------------

  private setSnapshotUserProperties(analytics: Analytics, snapshot: Snapshot) {
    this.setUserProperties(analytics, {
      qr_ready: snapshot.qr_ready === true ? "yes" : "no",
      qr_input_type: snapshot.data_type == null ? null : String(snapshot.data_type),
      has_image: snapshot.has_center_image === true ? "yes" : "no",
      has_caption: snapshot.has_caption === true ? "yes" : "no",
    });
  }

  private logStepScreenView(
    analytics: Analytics,
    step: QuickQrStep,
    language: Language,
    snapshot: Snapshot,
  ) {
    const screenName = `${analyticsIds.platformId}_${this.layout}_${step}`;
    if (this.lastScreenName === screenName) return;
    this.lastScreenName = screenName;

    // Same shape FlutterFire's logScreenView produced on web.
    this.logEvent(analytics, "screen_view", {
      screen_class: analyticsIds.toolId,
      screen_name: screenName,
      layout: this.layout,
      language,
      step,
      data_type: snapshot.data_type,
      qr_ready: snapshot.qr_ready,
      viewport_bucket: viewportBucket(),
      viewport_orientation: viewportOrientation(),
    });
  }

  private logEditorEvent(
    analytics: Analytics,
    name: string,
    snapshot: Snapshot,
    extra: Params = {},
  ) {
    this.logEvent(analytics, name, {
      layout: this.layout,
      viewport_bucket: viewportBucket(),
      viewport_orientation: viewportOrientation(),
      ...snapshot,
      ...extra,
    });
  }

  private logEvent(analytics: Analytics, name: string, params: Params = {}) {
    try {
      logEvent(analytics, name, sanitizeParameters(params));
    } catch (error) {
      debugLog(`Analytics event "${name}" failed`, error);
    }
  }

  private setUserProperties(analytics: Analytics, properties: Record<string, string | null>) {
    try {
      const truncated: Record<string, string | null> = {};
      for (const [name, value] of Object.entries(properties)) {
        truncated[name] = value == null ? null : truncate(value, 36);
      }
      setUserProperties(analytics, truncated);
    } catch (error) {
      debugLog("Analytics user properties failed", error);
    }
  }
}
