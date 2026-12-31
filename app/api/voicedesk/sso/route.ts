/**
 * POST /api/voicedesk/sso — server-side proxy that exchanges the secret
 * `VOICEDESK_INTEGRATION_KEY` for a short-lived portal SSO embed URL.
 *
 * Protected by the signed HttpOnly admin session cookie verified against
 * `ADMIN_PASSWORD`. Never exposes `VOICEDESK_INTEGRATION_KEY` to the browser.
 */

import { hasValidAdminSession, isAllowedAdminOrigin } from "@/lib/adminAuth";
import {
  fetchVoiceDesk,
  getVoiceDeskServerConfig,
  readUpstreamErrorMessage,
  resolveVoiceDeskEmbedUrl,
} from "@/lib/voicedeskServer";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

export async function POST(request: Request): Promise<Response> {
  if (!isAllowedAdminOrigin(request)) {
    return Response.json(
      { error: "Origin not allowed.", code: "FORBIDDEN_ORIGIN" },
      { status: 403, headers: NO_STORE_HEADERS },
    );
  }

  const authenticated = await hasValidAdminSession();
  if (!authenticated) {
    return Response.json(
      { error: "Admin sign-in required.", code: "UNAUTHORIZED" },
      { status: 401, headers: NO_STORE_HEADERS },
    );
  }

  const config = getVoiceDeskServerConfig();
  if (!config.configured) {
    return Response.json(
      { error: config.reason, code: "NOT_CONFIGURED" },
      { status: 503, headers: NO_STORE_HEADERS },
    );
  }

  const endpoint = `${config.apiBase}/api/clients/${encodeURIComponent(config.clientSlug)}/portal-sso-token`;

  let upstream: Response;
  try {
    upstream = await fetchVoiceDesk(endpoint, config.integrationKey, {
      method: "POST",
    });
  } catch (error) {
    const timedOut =
      error instanceof Error && error.name === "AbortError";
    return Response.json(
      {
        error: timedOut
          ? "VoiceDesk SSO request timed out after 8 seconds."
          : "Could not reach VoiceDesk AI right now. Please try again.",
        code: timedOut ? "TIMEOUT" : "NETWORK_ERROR",
      },
      { status: timedOut ? 504 : 502, headers: NO_STORE_HEADERS },
    );
  }

  if (!upstream.ok) {
    if (upstream.status === 401 || upstream.status === 403) {
      return Response.json(
        {
          error:
            "VoiceDesk rejected the integration key. Verify VOICEDESK_INTEGRATION_KEY and VOICEDESK_CLIENT_SLUG on the server.",
          code: "UPSTREAM_AUTH_ERROR",
        },
        { status: 502, headers: NO_STORE_HEADERS },
      );
    }

    const message = await readUpstreamErrorMessage(
      upstream,
      `VoiceDesk SSO returned HTTP ${upstream.status}.`,
    );
    return Response.json(
      { error: message, code: "UPSTREAM_ERROR" },
      { status: 502, headers: NO_STORE_HEADERS },
    );
  }

  let data: unknown;
  try {
    data = (await upstream.json()) as unknown;
  } catch {
    return Response.json(
      {
        error: "VoiceDesk returned an invalid SSO response.",
        code: "INVALID_RESPONSE",
      },
      { status: 502, headers: NO_STORE_HEADERS },
    );
  }

  const record =
    typeof data === "object" && data !== null
      ? (data as Record<string, unknown>)
      : null;
  const rawEmbedUrl =
    record && typeof record.embed_url === "string" ? record.embed_url : "";
  const embedUrl = resolveVoiceDeskEmbedUrl(rawEmbedUrl, config.apiBase);

  if (!embedUrl) {
    return Response.json(
      {
        error: "VoiceDesk did not return a valid embed URL.",
        code: "INVALID_EMBED_URL",
      },
      { status: 502, headers: NO_STORE_HEADERS },
    );
  }

  const expiresIn =
    record &&
    typeof record.expires_in === "number" &&
    Number.isFinite(record.expires_in) &&
    record.expires_in > 0
      ? Math.round(record.expires_in)
      : 300;

  return Response.json(
    { embed_url: embedUrl, expires_in: expiresIn },
    { status: 200, headers: NO_STORE_HEADERS },
  );
}
