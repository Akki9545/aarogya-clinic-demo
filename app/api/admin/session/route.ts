/**
 * GET /api/admin/session — report whether server-side admin authentication is
 * configured and whether the current request carries a valid signed HttpOnly
 * admin session cookie.
 */

import { hasValidAdminSession, isAdminAuthConfigured } from "@/lib/adminAuth";

export async function GET(): Promise<Response> {
  // Always read the incoming session cookie before branching so Next.js 16
  // Cache Components never prerenders this endpoint as static when
  // ADMIN_PASSWORD is unset at build time.
  const hasSession = await hasValidAdminSession();
  const configured = isAdminAuthConfigured();
  const authenticated = configured && hasSession;

  return Response.json(
    { configured, authenticated },
    { headers: { "Cache-Control": "no-store" } },
  );
}
