/**
 * POST /api/admin/login — verify `ADMIN_PASSWORD` in constant time and issue
 * a signed HttpOnly admin session cookie unlocking `/admin` and
 * `/api/voicedesk/*`.
 */

import { cookies } from "next/headers";
import {
  ADMIN_SESSION_COOKIE,
  ADMIN_SESSION_MAX_AGE_SECONDS,
  buildAdminCookieOptions,
  createAdminSessionToken,
  isAdminAuthConfigured,
  isAllowedAdminOrigin,
  verifyAdminPassword,
} from "@/lib/adminAuth";

export async function POST(request: Request): Promise<Response> {
  if (!isAllowedAdminOrigin(request)) {
    return Response.json(
      { ok: false, error: "Origin not allowed." },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  if (!isAdminAuthConfigured()) {
    return Response.json(
      {
        ok: false,
        code: "ADMIN_NOT_CONFIGURED",
        error:
          "ADMIN_PASSWORD is not configured on the server. Set it in your environment to enable admin login.",
      },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  let body: unknown;
  try {
    const raw = await request.text();
    if (Buffer.byteLength(raw, "utf8") > 4_096) {
      return Response.json(
        { ok: false, error: "Request body is too large." },
        { status: 413, headers: { "Cache-Control": "no-store" } },
      );
    }
    body = JSON.parse(raw) as unknown;
  } catch {
    return Response.json(
      { ok: false, error: "Invalid request payload." },
      { status: 400, headers: { "Cache-Control": "no-store" } },
    );
  }

  const password =
    typeof body === "object" &&
    body !== null &&
    typeof (body as Record<string, unknown>).password === "string"
      ? ((body as Record<string, unknown>).password as string)
      : "";

  if (!verifyAdminPassword(password)) {
    return Response.json(
      { ok: false, error: "Incorrect admin password." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  const token = createAdminSessionToken();
  if (!token) {
    return Response.json(
      { ok: false, error: "Could not initialize admin session." },
      { status: 500, headers: { "Cache-Control": "no-store" } },
    );
  }

  const cookieStore = await cookies();
  cookieStore.set(
    ADMIN_SESSION_COOKIE,
    token,
    buildAdminCookieOptions(request, ADMIN_SESSION_MAX_AGE_SECONDS),
  );

  return Response.json(
    { ok: true },
    { headers: { "Cache-Control": "no-store" } },
  );
}
