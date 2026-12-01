/**
 * Reading prefilled QR data from the page URL, and classifying QR payloads
 * for analytics. Ported 1:1 from the Flutter app.
 *
 * Supported forms:
 *   /?value=…  /?data=…  /?text=…  /?qr=…
 *   /value?…            (bare query after a `value` path segment)
 *   /value=…            (path segment)
 *   /value/…            (next path segment)
 *   /#/?value=… etc.    (same forms inside the hash fragment)
 */

const QUERY_PARAMETERS = ["value", "data", "text", "qr"] as const;

function hasData(value: string | null | undefined): value is string {
  return value != null && value.trim().length > 0;
}

function pathSegments(url: URL): string[] {
  return url.pathname
    .split("/")
    .filter((segment) => segment.length > 0)
    .map(safeDecode);
}

function safeDecode(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/** Dart's `Uri.decodeQueryComponent`: `+` is a space, then percent-decode. */
function decodeQueryComponent(value: string): string {
  return safeDecode(value.replace(/\+/g, " "));
}

function bareValueQueryData(url: URL): string | null {
  const query = url.search.startsWith("?") ? url.search.slice(1) : url.search;
  if (!query) return null;

  const segments = pathSegments(url);
  const last = (segments.at(-1) ?? "").toLowerCase();
  if (last !== "value" && last !== "value=") return null;

  return decodeQueryComponent(query);
}

function valuePathData(url: URL): string | null {
  const segments = pathSegments(url);

  for (const segment of [...segments].reverse()) {
    if (segment.toLowerCase().startsWith("value=")) {
      return segment.slice("value=".length);
    }
  }

  for (let index = 0; index < segments.length - 1; index++) {
    if (segments[index].toLowerCase() === "value") {
      return segments[index + 1];
    }
  }

  return null;
}

function extractInitialQrData(url: URL): string | null {
  for (const name of QUERY_PARAMETERS) {
    const value = url.searchParams.get(name);
    if (hasData(value)) return value;
  }

  const bare = bareValueQueryData(url);
  if (hasData(bare)) return bare;

  const fromPath = valuePathData(url);
  if (hasData(fromPath)) return fromPath;

  return null;
}

function extractInitialQrDataFromFragment(url: URL): string | null {
  const fragment = url.hash.startsWith("#") ? url.hash.slice(1) : url.hash;
  if (!fragment) return null;

  const normalized = fragment.startsWith("/") ? fragment : `/${fragment}`;
  try {
    return extractInitialQrData(new URL(`https://free-qrcode.com${normalized}`));
  } catch {
    return null;
  }
}

export function initialQrDataFromUrl(href: string): string | null {
  let url: URL;
  try {
    url = new URL(href);
  } catch {
    return null;
  }
  return extractInitialQrData(url) ?? extractInitialQrDataFromFragment(url);
}

export type QrDataType =
  | "empty"
  | "url"
  | "email"
  | "phone"
  | "wifi"
  | "sms"
  | "geo"
  | "payment"
  | "whatsapp"
  | "text";

const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const PHONE_PATTERN = /^\+?[0-9()\-\s]{7,}$/;

export function classifyQrData(value: string): QrDataType {
  const trimmed = value.trim();
  if (!trimmed) return "empty";

  const lower = trimmed.toLowerCase();
  if (lower.startsWith("http://") || lower.startsWith("https://")) return "url";
  if (lower.startsWith("mailto:") || EMAIL_PATTERN.test(trimmed)) return "email";
  if (lower.startsWith("tel:") || PHONE_PATTERN.test(trimmed)) return "phone";
  if (lower.startsWith("wifi:")) return "wifi";
  if (lower.startsWith("sms:")) return "sms";
  if (lower.startsWith("geo:")) return "geo";
  if (lower.startsWith("upi:")) return "payment";
  if (lower.startsWith("whatsapp://")) return "whatsapp";
  return "text";
}
