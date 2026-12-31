/**
 * Server-only VoiceDesk AI SaaS configuration and fetch utilities.
 *
 * Reads `VOICEDESK_API_BASE`, `VOICEDESK_CLIENT_SLUG`, and
 * `VOICEDESK_INTEGRATION_KEY` exclusively on the server. Never import this
 * module from client components.
 */

const DEFAULT_VOICEDESK_BASE =
  "https://voicedesk-ai-production-15fd93fd.up.railway.app";
const DEFAULT_CLIENT_SLUG = "dental-clinic";
const SLUG_PATTERN = /^[a-z0-9][a-z0-9-_]{0,63}$/i;

/** Timeout applied to every upstream VoiceDesk API proxy request (ms). */
export const VOICEDESK_REQUEST_TIMEOUT_MS = 8_000;

/** Resolved server-side VoiceDesk configuration. */
export type VoiceDeskServerConfig =
  | {
      configured: true;
      apiBase: string;
      apiOrigin: string;
      clientSlug: string;
      integrationKey: string;
    }
  | {
      configured: false;
      reason: string;
    };

/** Validate and normalize an upstream base URL without trailing slashes. */
function normalizeApiBase(raw: string): { base: string; origin: string } | null {
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    if (parsed.username || parsed.password) {
      return null;
    }
    const base = parsed.toString().replace(/\/+$/, "");
    return { base, origin: parsed.origin };
  } catch {
    return null;
  }
}

/**
 * Resolve server-only VoiceDesk credentials and endpoint metadata.
 * Never falls back to `NEXT_PUBLIC_*` for the integration key.
 */
export function getVoiceDeskServerConfig(): VoiceDeskServerConfig {
  const integrationKey = (process.env.VOICEDESK_INTEGRATION_KEY ?? "").trim();
  if (!integrationKey) {
    return {
      configured: false,
      reason:
        "VOICEDESK_INTEGRATION_KEY is not configured on the server yet. Add it to your environment and restart.",
    };
  }

  const rawBase =
    (process.env.VOICEDESK_API_BASE ?? "").trim() ||
    (process.env.NEXT_PUBLIC_VOICEDESK_URL ?? "").trim() ||
    DEFAULT_VOICEDESK_BASE;
  const parsedBase = normalizeApiBase(rawBase);
  if (!parsedBase) {
    return {
      configured: false,
      reason: "VOICEDESK_API_BASE must be a valid http(s) URL.",
    };
  }

  const clientSlug =
    (process.env.VOICEDESK_CLIENT_SLUG ?? "").trim() ||
    (process.env.NEXT_PUBLIC_VOICEDESK_CLIENT_SLUG ?? "").trim() ||
    DEFAULT_CLIENT_SLUG;
  if (!SLUG_PATTERN.test(clientSlug)) {
    return {
      configured: false,
      reason: "VOICEDESK_CLIENT_SLUG contains invalid characters.",
    };
  }

  return {
    configured: true,
    apiBase: parsedBase.base,
    apiOrigin: parsedBase.origin,
    clientSlug,
    integrationKey,
  };
}

/**
 * Execute an upstream VoiceDesk request with `X-VoiceDesk-Key` and an 8-second
 * abort timeout.
 */
export async function fetchVoiceDesk(
  url: string,
  integrationKey: string,
  init: Omit<RequestInit, "signal" | "headers"> & {
    headers?: Record<string, string>;
  },
): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(
    () => controller.abort(),
    VOICEDESK_REQUEST_TIMEOUT_MS,
  );

  try {
    return await fetch(url, {
      ...init,
      headers: {
        Accept: "application/json",
        ...init.headers,
        "X-VoiceDesk-Key": integrationKey,
      },
      cache: "no-store",
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timeout);
  }
}

/** Extract a safe, bounded error message from an upstream JSON/text body. */
export async function readUpstreamErrorMessage(
  response: Response,
  fallback: string,
): Promise<string> {
  try {
    const text = await response.text();
    if (!text) return fallback;
    try {
      const parsed = JSON.parse(text) as unknown;
      if (typeof parsed === "object" && parsed !== null) {
        const record = parsed as Record<string, unknown>;
        const candidate = record.detail ?? record.error ?? record.message;
        if (typeof candidate === "string" && candidate.trim().length > 0) {
          return candidate.trim().slice(0, 200);
        }
      }
    } catch {
      // Plain-text upstream error body.
    }
    return text.replace(/\s+/g, " ").trim().slice(0, 200) || fallback;
  } catch {
    return fallback;
  }
}

/**
 * Validate and resolve an SSO `embed_url` returned by VoiceDesk.
 * Accepts absolute `https:` URLs (and `http:` only if the configured API base
 * itself uses `http:` for local dev) or relative paths resolved against `apiBase`.
 */
export function resolveVoiceDeskEmbedUrl(
  rawUrl: string,
  apiBase: string,
): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  try {
    const baseParsed = new URL(apiBase);
    const resolved = new URL(trimmed, `${baseParsed.origin}/`);
    if (resolved.username || resolved.password) return null;
    if (resolved.protocol === "https:") return resolved.toString();
    if (resolved.protocol === "http:" && baseParsed.protocol === "http:") {
      return resolved.toString();
    }
    return null;
  } catch {
    return null;
  }
}
