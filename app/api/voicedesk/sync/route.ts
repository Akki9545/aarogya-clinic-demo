/**
 * POST /api/voicedesk/sync — server-side proxy that validates structured clinic
 * data (< 18 KB) and forwards it to VoiceDesk AI using the server-only
 * `VOICEDESK_INTEGRATION_KEY`.
 *
 * Protected by the signed HttpOnly admin session cookie verified against
 * `ADMIN_PASSWORD`.
 */

import { hasValidAdminSession, isAllowedAdminOrigin } from "@/lib/adminAuth";
import {
  fetchVoiceDesk,
  getVoiceDeskServerConfig,
  readUpstreamErrorMessage,
} from "@/lib/voicedeskServer";
import {
  VOICEDESK_SYNC_MAX_BYTES,
  pickAllowedSyncPayload,
} from "@/lib/voicedeskSync";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

export async function POST(request: Request): Promise<Response> {
  if (!isAllowedAdminOrigin(request)) {
    return Response.json(
      { ok: false, error: "Origin not allowed.", code: "FORBIDDEN_ORIGIN" },
      { status: 403, headers: NO_STORE_HEADERS },
    );
  }

  const authenticated = await hasValidAdminSession();
  if (!authenticated) {
    return Response.json(
      { ok: false, error: "Admin sign-in required.", code: "UNAUTHORIZED" },
      { status: 401, headers: NO_STORE_HEADERS },
    );
  }

  const declaredLength = Number.parseInt(
    request.headers.get("content-length") ?? "",
    10,
  );
  if (
    Number.isFinite(declaredLength) &&
    declaredLength >= VOICEDESK_SYNC_MAX_BYTES
  ) {
    return Response.json(
      {
        ok: false,
        error: "Sync payload must be smaller than 18 KB.",
        code: "PAYLOAD_TOO_LARGE",
      },
      { status: 413, headers: NO_STORE_HEADERS },
    );
  }

  let rawBody: string;
  try {
    rawBody = await request.text();
  } catch {
    return Response.json(
      { ok: false, error: "Could not read sync payload.", code: "BAD_REQUEST" },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  if (Buffer.byteLength(rawBody, "utf8") >= VOICEDESK_SYNC_MAX_BYTES) {
    return Response.json(
      {
        ok: false,
        error: "Sync payload must be smaller than 18 KB.",
        code: "PAYLOAD_TOO_LARGE",
      },
      { status: 413, headers: NO_STORE_HEADERS },
    );
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawBody) as unknown;
  } catch {
    return Response.json(
      { ok: false, error: "Invalid JSON payload.", code: "BAD_REQUEST" },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const sanitized = pickAllowedSyncPayload(parsed);
  if (!sanitized) {
    return Response.json(
      {
        ok: false,
        error:
          "Payload must be a JSON object with at least one clinic data field.",
        code: "BAD_REQUEST",
      },
      { status: 400, headers: NO_STORE_HEADERS },
    );
  }

  const serialized = JSON.stringify(sanitized);
  const payloadBytes = Buffer.byteLength(serialized, "utf8");
  if (payloadBytes >= VOICEDESK_SYNC_MAX_BYTES) {
    return Response.json(
      {
        ok: false,
        error: "Sync payload must be smaller than 18 KB.",
        code: "PAYLOAD_TOO_LARGE",
      },
      { status: 413, headers: NO_STORE_HEADERS },
    );
  }

  const config = getVoiceDeskServerConfig();
  if (!config.configured) {
    return Response.json(
      { ok: false, error: config.reason, code: "NOT_CONFIGURED" },
      { status: 503, headers: NO_STORE_HEADERS },
    );
  }

  const endpoint = `${config.apiBase}/api/clients/${encodeURIComponent(config.clientSlug)}/sync-data`;

  let upstream: Response;
  try {
    upstream = await fetchVoiceDesk(endpoint, config.integrationKey, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: serialized,
    });
  } catch (error) {
    const timedOut =
      error instanceof Error && error.name === "AbortError";
    return Response.json(
      {
        ok: false,
        error: timedOut
          ? "VoiceDesk sync timed out after 8 seconds."
          : "VoiceDesk AI is temporarily unreachable.",
        code: timedOut ? "TIMEOUT" : "NETWORK_ERROR",
      },
      { status: timedOut ? 504 : 502, headers: NO_STORE_HEADERS },
    );
  }

  if (!upstream.ok) {
    if (upstream.status === 401 || upstream.status === 403) {
      return Response.json(
        {
          ok: false,
          error:
            "VoiceDesk rejected the integration key. Verify VOICEDESK_INTEGRATION_KEY and VOICEDESK_CLIENT_SLUG.",
          code: "UPSTREAM_AUTH_ERROR",
        },
        { status: 502, headers: NO_STORE_HEADERS },
      );
    }

    const message = await readUpstreamErrorMessage(
      upstream,
      `VoiceDesk sync returned HTTP ${upstream.status}.`,
    );
    return Response.json(
      { ok: false, error: message, code: "UPSTREAM_ERROR" },
      { status: 502, headers: NO_STORE_HEADERS },
    );
  }

  return Response.json(
    {
      ok: true,
      synced_at: new Date().toISOString(),
      payload_bytes: payloadBytes,
    },
    { status: 200, headers: NO_STORE_HEADERS },
  );
}
