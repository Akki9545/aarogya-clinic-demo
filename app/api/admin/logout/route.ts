/**
 * POST /api/admin/logout — clear the signed HttpOnly admin session cookie.
 */

import { cookies } from "next/headers";
import {
  ADMIN_SESSION_COOKIE,
  buildAdminCookieOptions,
  isAllowedAdminOrigin,
} from "@/lib/adminAuth";

export async function POST(request: Request): Promise<Response> {
  if (!isAllowedAdminOrigin(request)) {
    return Response.json(
      { ok: false, error: "Origin not allowed." },
      { status: 403, headers: { "Cache-Control": "no-store" } },
    );
  }

  const cookieStore = await cookies();
  cookieStore.set(
    ADMIN_SESSION_COOKIE,
    "",
    buildAdminCookieOptions(request, 0),
  );

  return Response.json(
    { ok: true },
    { headers: { "Cache-Control": "no-store" } },
  );
}
