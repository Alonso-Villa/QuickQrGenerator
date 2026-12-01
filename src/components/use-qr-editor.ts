"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

import {
  currentLayout,
  QuickQrAnalyticsTracker,
  type QuickQrLayout,
  type Snapshot,
} from "@/lib/analytics";
import {
  colors,
  DEFAULT_CAPTION_SIZE,
  DEFAULT_OUTLINE_WIDTH,
  LARGE_LAYOUT_MIN_WIDTH,
  TRANSPARENT,
} from "@/lib/constants";
import type { Language } from "@/lib/i18n";
import { classifyQrData, initialQrDataFromUrl } from "@/lib/qr-data";
import { exportQrCardPng, type CenterImage, type QrCardOptions } from "@/lib/qr-render";

export const DOWNLOAD_FILE_NAME = "free-qr-code.png";

export interface LoadedImage {
  element: CenterImage;
  url: string;
}

export interface EditorState {
  lang: Language;
  data: string;
  color: string;
  background: string;
  rounded: boolean;
  outline: boolean;
  outlineWidth: number;
  caption: string;
  captionSize: number;
  image: LoadedImage | null;
  previewVersion: number;
}

const initialEditorState: EditorState = {
  lang: "en",
  data: "",
  color: colors.darkBlue,
  background: colors.white,
  rounded: false,
  outline: false,
  outlineWidth: DEFAULT_OUTLINE_WIDTH,
  caption: "",
  captionSize: DEFAULT_CAPTION_SIZE,
  image: null,
  previewVersion: 0,
};

/** Flutter `Color.value` hex (AARRGGBB, upper-case) for analytics continuity. */
function analyticsHex(color: string): string {
  if (color === TRANSPARENT) return "00000000";
  return `FF${color.replace("#", "").toUpperCase()}`;
}

function snapshotOf(s: EditorState): Snapshot {
  const caption = s.caption.trim();
  return {
    data_type: classifyQrData(s.data),
    data_length: s.data.length,
    qr_ready: s.data.length > 0,
    rounded_corners: s.rounded,
    outline_enabled: s.outline,
    outline_width: Math.round(s.outlineWidth),
    has_center_image: s.image != null,
    has_caption: caption.length > 0,
    caption_length: caption.length,
    caption_size: Math.round(s.captionSize),
    code_color: analyticsHex(s.color),
    bg_color: analyticsHex(s.background),
    preview_version: s.previewVersion,
  };
}

// ---- layout (large / small) as an external store --------------------------------

const LARGE_QUERY = `(min-width: ${LARGE_LAYOUT_MIN_WIDTH + 1}px)`;

function subscribeLayout(onChange: () => void) {
  const mql = window.matchMedia(LARGE_QUERY);
  mql.addEventListener("change", onChange);
  return () => mql.removeEventListener("change", onChange);
}

function useLayout(): QuickQrLayout {
  return useSyncExternalStore(
    subscribeLayout,
    () => (window.matchMedia(LARGE_QUERY).matches ? "large" : "small"),
    () => "large",
  );
}

function loadImage(file: File): Promise<LoadedImage> {
  const url = URL.createObjectURL(file);
  const element = new Image();
  element.src = url;
  return element
    .decode()
    .then(() => ({ element, url }))
    .catch((error) => {
      URL.revokeObjectURL(url);
      throw error;
    });
}

export function useQrEditor() {
  const layout = useLayout();
  const [tracker] = useState(() => new QuickQrAnalyticsTracker(currentLayout()));
  const [state, setState] = useState<EditorState>(initialEditorState);
  const [draft, setDraft] = useState("");

  // Mirror of the latest state so async handlers and analytics see committed values
  // synchronously (Flutter's setState was synchronous).
  const stateRef = useRef(state);
  const flags = useRef({ inputStarted: false, supportShown: false, urlApplied: false });

  const commit = useCallback((patch: Partial<EditorState>, bumpPreview = true): EditorState => {
    const prev = stateRef.current;
    const next: EditorState = {
      ...prev,
      ...patch,
      previewVersion: bumpPreview ? prev.previewVersion + 1 : prev.previewVersion,
    };
    stateRef.current = next;
    setState(next);
    return next;
  }, []);

  const snap = () => snapshotOf(stateRef.current);
  const lang = () => stateRef.current.lang;

  useEffect(() => {
    tracker.setLayout(layout);
  }, [tracker, layout]);

  useEffect(() => {
    document.documentElement.lang = state.lang;
  }, [state.lang]);

  // ---- actions --------------------------------------------------------------------

  const submit = useCallback(
    (value: string, source: "keyboard" | "button" | "url") => {
      const next = commit({ data: value });
      const snapshot = snapshotOf(next);

      void tracker.trackInputSubmitted(
        next.lang,
        source,
        next.data ? "accepted" : "empty",
        snapshot,
      );
      if (!next.data) return;

      window.scrollTo({ top: 0 });
      void tracker.trackQrGenerated(next.lang, source, snapshot);
      void tracker.trackStepView("customize", next.lang, snapshot);
      void tracker.trackStepView("download", next.lang, snapshot);

      if (!flags.current.supportShown) {
        flags.current.supportShown = true;
        void tracker.trackSupportAction(next.lang, "shown", snapshot);
      }
    },
    [commit, tracker],
  );

  // Session start + prefilled data from the URL (?value=…, /value/…, #/?value=…).
  useEffect(() => {
    void tracker.initialize(stateRef.current.lang);
    void tracker.trackStepView("input", stateRef.current.lang, snapshotOf(stateRef.current));

    if (flags.current.urlApplied) return;
    flags.current.urlApplied = true;
    const initial = initialQrDataFromUrl(window.location.href);
    if (initial) {
      flags.current.inputStarted = true;
      // Deferred so it isn't a synchronous setState inside the effect body.
      queueMicrotask(() => {
        setDraft(initial);
        submit(initial, "url");
      });
    }
  }, [tracker, submit]);

  // Page visibility (Flutter's AppLifecycleState on web).
  useEffect(() => {
    const onVisibility = () =>
      void tracker.trackLifecycle(
        document.visibilityState === "hidden" ? "hidden" : "resumed",
        lang(),
        snap(),
      );
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [tracker]);

  const toggleLanguage = () => {
    const previous = lang();
    const next = commit({ lang: previous === "en" ? "es" : "en" }, false);
    void tracker.trackLanguageToggle(next.lang, previous, snapshotOf(next));
  };

  const changeDraft = (value: string) => {
    setDraft(value);
    const hasValue = value.trim().length > 0;
    if (!flags.current.inputStarted && hasValue) {
      flags.current.inputStarted = true;
      void tracker.trackInputStarted(lang(), classifyQrData(value), value.length);
    } else if (flags.current.inputStarted && !hasValue) {
      flags.current.inputStarted = false;
      void tracker.trackInputCleared(lang());
    }
  };

  const requestReset = () => void tracker.trackReset(lang(), "requested", snap());

  const confirmReset = () => {
    void tracker.trackReset(lang(), "confirmed", snap());
    const old = stateRef.current.image;
    if (old) URL.revokeObjectURL(old.url);

    const next = { ...initialEditorState, lang: stateRef.current.lang };
    stateRef.current = next;
    setState(next);
    setDraft("");
    flags.current.inputStarted = false;
    flags.current.supportShown = false;
    void tracker.trackStepView("input", next.lang, snapshotOf(next));
  };

  const customize = (control: string, action: string) =>
    void tracker.trackCustomization(lang(), control, action, snap());

  const pickerOpened = (control: "qr_color" | "background") => customize(control, "picker_opened");

  const pickedColor = (control: "qr_color" | "background", color: string | null) => {
    if (color == null) return customize(control, "picker_cancelled");
    commit(control === "qr_color" ? { color } : { background: color });
    customize(control, "changed");
  };

  const clearBackground = () => {
    if (stateRef.current.background === TRANSPARENT) return;
    commit({ background: TRANSPARENT });
    customize("background", "cleared");
  };

  const setRounded = (value: boolean) => {
    if (stateRef.current.rounded === value) return;
    commit({ rounded: value });
    customize("rounded_corners", value ? "enabled" : "disabled");
  };

  const setOutline = (value: boolean) => {
    if (stateRef.current.outline === value) return;
    commit({ outline: value });
    customize("outline", value ? "enabled" : "disabled");
  };

  const setOutlineWidth = (value: number) => commit({ outlineWidth: value });
  const commitOutlineWidth = () => customize("outline_width", "changed");

  const setCaption = (value: string) => {
    const had = stateRef.current.caption.trim().length > 0;
    commit({ caption: value });
    const has = value.trim().length > 0;
    if (!had && has) customize("caption", "added");
    else if (had && !has) customize("caption", "cleared");
  };

  const setCaptionSize = (value: number) => commit({ captionSize: value });
  const commitCaptionSize = () => customize("caption_size", "changed");

  const imagePickerOpened = () => customize("center_image", "picker_opened");

  const pickedImage = async (file: File | null) => {
    if (!file) return customize("center_image", "picker_cancelled");
    try {
      const image = await loadImage(file);
      const old = stateRef.current.image;
      if (old) URL.revokeObjectURL(old.url);
      commit({ image });
      customize("center_image", "added");
    } catch {
      customize("center_image", "picker_cancelled");
    }
  };

  const removeImage = () => {
    const old = stateRef.current.image;
    if (!old) return;
    URL.revokeObjectURL(old.url);
    commit({ image: null });
    customize("center_image", "removed");
  };

  const download = async (options: QrCardOptions) => {
    void tracker.trackDownload(lang(), "attempt", snap(), DOWNLOAD_FILE_NAME);
    try {
      const blob = await exportQrCardPng(options, 3);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = DOWNLOAD_FILE_NAME;
      anchor.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      void tracker.trackDownload(lang(), "success", snap(), DOWNLOAD_FILE_NAME);
    } catch (error) {
      void tracker.trackDownload(lang(), "failure", snap(), DOWNLOAD_FILE_NAME, String(error));
    }
  };

  const supportPressed = () => void tracker.trackSupportAction(lang(), "clicked", snap());
  const supportReady = () => void tracker.trackSupportAction(lang(), "stripe_loaded", snap());

  const outbound = (destination: string, href: string) =>
    void tracker.trackOutboundClick(lang(), destination, href, snap());

  return {
    state,
    draft,
    layout,
    actions: {
      submit,
      changeDraft,
      toggleLanguage,
      requestReset,
      confirmReset,
      pickerOpened,
      pickedColor,
      clearBackground,
      setRounded,
      setOutline,
      setOutlineWidth,
      commitOutlineWidth,
      setCaption,
      setCaptionSize,
      commitCaptionSize,
      imagePickerOpened,
      pickedImage,
      removeImage,
      download,
      supportPressed,
      supportReady,
      outbound,
    },
  };
}

export type QrEditorActions = ReturnType<typeof useQrEditor>["actions"];
