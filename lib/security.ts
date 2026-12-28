/**
 * Pure input-sanitization, prototype-pollution protection, and strict URL/phone
 * validation helpers shared across the client-side clinic demo.
 *
 * Kept dependency-free so `lib/clinicStore.ts`, `lib/booking.ts`, `lib/emi.ts`,
 * and UI components can import these helpers without circular dependencies.
 */

/** Maximum digits permitted by ITU-T E.164 phone numbers. */
export const MAX_PHONE_DIGITS = 15;

/** Minimum digits required for a valid WhatsApp destination number. */
export const MIN_WHATSAPP_DIGITS = 7;

/** Minimum digits required for a clickable `tel:` link (supports emergency codes). */
export const MIN_TEL_DIGITS = 3;

/** Maximum message length encoded into outbound WhatsApp pre-filled links. */
export const MAX_WHATSAPP_MESSAGE_LENGTH = 2000;

/** Property names blocked to prevent prototype pollution during JSON merge/hydration. */
const DANGEROUS_KEYS = new Set(["__proto__", "constructor", "prototype"]);

/** Returns true when a key name could pollute or traverse object prototypes. */
export function isDangerousKey(key: string): boolean {
  return DANGEROUS_KEYS.has(key);
}

/**
 * Removes ASCII control characters (0x00-0x1F and 0x7F) from single-line strings
 * without regular-expression backtracking.
 */
export function stripControlChars(value: string): string {
  let out = "";
  for (let i = 0; i < value.length; i++) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) {
      continue;
    }
    out += value[i];
  }
  return out;
}

/**
 * Strips control characters and caps length without trimming trailing spaces.
 * Intended for live controlled text inputs where users may type spaces.
 */
export function sanitizeInlineText(value: string, maxLength: number): string {
  const cleaned = stripControlChars(value);
  return cleaned.length > maxLength ? cleaned.slice(0, maxLength) : cleaned;
}

/**
 * Strips control characters, trims leading/trailing whitespace, and caps length.
 * Intended for persisted store fields, identifiers, and outbound messages.
 */
export function sanitizeStoredText(value: string, maxLength: number): string {
  const cleaned = stripControlChars(value).trim();
  return cleaned.length > maxLength ? cleaned.slice(0, maxLength) : cleaned;
}

/** Keep only ASCII digits from a phone/WhatsApp string, capped at E.164 max (15). */
export function sanitizePhoneDigits(value: string): string {
  return value.replace(/[^\d]/g, "").slice(0, MAX_PHONE_DIGITS);
}

/**
 * Normalize and validate a WhatsApp `wa.me` target number.
 * Prefixes `91` for 10-digit Indian numbers and returns `""` when outside 7-15 digits.
 */
export function normalizeWhatsAppDigits(raw: string): string {
  const digits = sanitizePhoneDigits(raw);
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  if (
    normalized.length < MIN_WHATSAPP_DIGITS ||
    normalized.length > MAX_PHONE_DIGITS
  ) {
    return "";
  }
  return normalized;
}

/**
 * Construct a strict `tel:` URI containing an optional single leading `+`
 * followed by 3-15 ASCII digits, or `null` when input is invalid.
 */
export function buildSafeTelHref(raw: string): string | null {
  const trimmed = stripControlChars(raw).trim();
  const digits = sanitizePhoneDigits(trimmed);
  if (digits.length < MIN_TEL_DIGITS || digits.length > MAX_PHONE_DIGITS) {
    return null;
  }
  return trimmed.startsWith("+") ? `tel:+${digits}` : `tel:${digits}`;
}

/**
 * Validate that a URL strictly points to `https://wa.me/<7-15 digits>` with no
 * embedded credentials or unexpected protocol (`javascript:`, `data:`, etc.).
 */
export function isSafeWhatsAppUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== "https:") return false;
    if (parsed.origin !== "https://wa.me") return false;
    if (parsed.username || parsed.password) return false;
    const pathDigits = parsed.pathname.slice(1);
    return (
      parsed.pathname.startsWith("/") &&
      pathDigits.length >= MIN_WHATSAPP_DIGITS &&
      pathDigits.length <= MAX_PHONE_DIGITS &&
      /^\d+$/.test(pathDigits)
    );
  } catch {
    return false;
  }
}

/**
 * Build a validated, URL-encoded `https://wa.me/<digits>?text=...` URL.
 * Falls back to `fallbackDigits` if `targetDigits` fails E.164 bounds checks.
 */
export function buildSafeWhatsAppHref(
  targetDigits: string,
  fallbackDigits: string,
  message: string,
): string {
  const resolvedTarget =
    normalizeWhatsAppDigits(targetDigits) ||
    normalizeWhatsAppDigits(fallbackDigits);
  const boundedMessage =
    message.length > MAX_WHATSAPP_MESSAGE_LENGTH
      ? message.slice(0, MAX_WHATSAPP_MESSAGE_LENGTH)
      : message;
  return `https://wa.me/${resolvedTarget}?text=${encodeURIComponent(boundedMessage)}`;
}

/**
 * Validates that a stored URL string is a plain `http:` or `https:` URL with no
 * embedded credentials, safe to open in a new tab or embed in a vCard NOTE.
 * Returns false for `javascript:`, `data:`, empty, or malformed input.
 */
export function isSafeHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    if (parsed.username || parsed.password) return false;
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

/**
 * Strips HTML tag patterns, ASCII control characters, and repeated spaces from
 * private feedback messages before persistence, keeping stored text XSS-free
 * and single-paragraph readable.
 */
export function sanitizeMessageText(value: string, maxLength: number): string {
  const withoutTags = stripControlChars(value).replace(/<[^>]*>/g, " ");
  const collapsed = withoutTags.replace(/ {2,}/g, " ");
  return sanitizeStoredText(collapsed, maxLength);
}

/**
 * Truncate text safely by Unicode code points so its UTF-8 encoding does not
 * exceed `maxBytes` (prevents surrogate splitting and QR payload overflows).
 */
export function truncateToUtf8Bytes(input: string, maxBytes: number): string {
  if (maxBytes <= 0) return "";
  const encoder = new TextEncoder();
  if (encoder.encode(input).length <= maxBytes) return input;
  let result = "";
  let used = 0;
  for (const ch of input) {
    const bytes = encoder.encode(ch).length;
    if (used + bytes > maxBytes) break;
    result += ch;
    used += bytes;
  }
  return result;
}
