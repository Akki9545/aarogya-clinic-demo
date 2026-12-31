/**
 * Server-only admin authentication helpers using a signed HttpOnly cookie.
 *
 * Uses Node `crypto` HMAC-SHA256 tokens verified with `timingSafeEqual`.
 * Never import this module from client components.
 */

import {
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
} from "node:crypto";
import { cookies } from "next/headers";

/** HttpOnly cookie carrying the signed admin session token. */
export const ADMIN_SESSION_COOKIE = "aarogya_admin_session";

/** Admin session lifetime in seconds (12 hours). */
export const ADMIN_SESSION_MAX_AGE_SECONDS = 12 * 60 * 60;

interface AdminSessionPayload {
  role: "admin";
  iat: number;
  exp: number;
  nonce: string;
}

/** Return the trimmed server-only `ADMIN_PASSWORD`, or empty string if unset. */
function getAdminPassword(): string {
  return (process.env.ADMIN_PASSWORD ?? "").trim();
}

/** Returns true when server-side admin authentication is configured. */
export function isAdminAuthConfigured(): boolean {
  return getAdminPassword().length > 0;
}

/**
 * Derive the HMAC-SHA256 signing key. Uses `ADMIN_SESSION_SECRET` when set;
 * otherwise deterministically derives a domain-separated key from
 * `ADMIN_PASSWORD` so tokens remain valid across server restarts/workers.
 */
function getSigningKey(): Buffer | null {
  const explicitSecret = (process.env.ADMIN_SESSION_SECRET ?? "").trim();
  if (explicitSecret.length > 0) {
    return createHash("sha256")
      .update(`explicit:${explicitSecret}`, "utf8")
      .digest();
  }
  const password = getAdminPassword();
  if (password.length === 0) return null;
  return createHmac("sha256", password)
    .update("aarogya-admin-session-v1", "utf8")
    .digest();
}

/** Hash both inputs before `timingSafeEqual` so length differences never leak. */
function safeStringEqual(left: string, right: string): boolean {
  const leftHash = createHash("sha256").update(left, "utf8").digest();
  const rightHash = createHash("sha256").update(right, "utf8").digest();
  return timingSafeEqual(leftHash, rightHash);
}

/** Constant-time check of a candidate password against `ADMIN_PASSWORD`. */
export function verifyAdminPassword(candidate: string): boolean {
  const configured = getAdminPassword();
  if (configured.length === 0 || candidate.length === 0) return false;
  return safeStringEqual(candidate, configured);
}

/** Sign a fresh admin session token valid for `ADMIN_SESSION_MAX_AGE_SECONDS`. */
export function createAdminSessionToken(): string | null {
  const key = getSigningKey();
  if (!key) return null;

  const nowSec = Math.floor(Date.now() / 1000);
  const payload: AdminSessionPayload = {
    role: "admin",
    iat: nowSec,
    exp: nowSec + ADMIN_SESSION_MAX_AGE_SECONDS,
    nonce: randomBytes(12).toString("hex"),
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url",
  );
  const signature = createHmac("sha256", key)
    .update(encodedPayload, "utf8")
    .digest("base64url");

  return `${encodedPayload}.${signature}`;
}

/** Verify signature, structure, role, and expiry of an admin session token. */
export function verifyAdminSessionToken(token: string | undefined): boolean {
  if (!token) return false;
  const key = getSigningKey();
  if (!key) return false;

  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [encodedPayload, givenSignature] = parts;
  if (!encodedPayload || !givenSignature) return false;

  const expectedSignature = createHmac("sha256", key)
    .update(encodedPayload, "utf8")
    .digest();

  let givenBuffer: Buffer;
  try {
    givenBuffer = Buffer.from(givenSignature, "base64url");
  } catch {
    return false;
  }

  if (givenBuffer.length !== expectedSignature.length) return false;
  if (!timingSafeEqual(givenBuffer, expectedSignature)) return false;

  try {
    const parsed = JSON.parse(
      Buffer.from(encodedPayload, "base64url").toString("utf8"),
    ) as unknown;
    if (typeof parsed !== "object" || parsed === null) return false;
    const record = parsed as Record<string, unknown>;
    const nowSec = Math.floor(Date.now() / 1000);
    return (
      record.role === "admin" &&
      typeof record.iat === "number" &&
      typeof record.exp === "number" &&
      Number.isFinite(record.iat) &&
      Number.isFinite(record.exp) &&
      record.iat <= nowSec + 60 &&
      record.exp > nowSec
    );
  } catch {
    return false;
  }
}

/** Read and verify the signed HttpOnly admin cookie for the current request. */
export async function hasValidAdminSession(): Promise<boolean> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_SESSION_COOKIE)?.value;
  return verifyAdminSessionToken(token);
}

/** Determine whether the incoming request arrived over HTTPS (proxy-aware). */
export function isHttpsRequest(request: Request): boolean {
  const forwardedProto = request.headers.get("x-forwarded-proto");
  if (forwardedProto) {
    return forwardedProto.split(",")[0]?.trim().toLowerCase() === "https";
  }
  try {
    return new URL(request.url).protocol === "https:";
  } catch {
    return process.env.NODE_ENV === "production";
  }
}

/**
 * Defense-in-depth CSRF check for cookie-authenticated POST routes.
 * Allows requests without an `Origin` header (server/CLI calls); when an
 * `Origin` header is present, its host must match the request host.
 */
export function isAllowedAdminOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return true;

  const expectedHost = (
    request.headers.get("x-forwarded-host") ??
    request.headers.get("host") ??
    ""
  )
    .split(",")[0]
    ?.trim()
    .toLowerCase();

  if (!expectedHost) return false;

  try {
    const parsedOrigin = new URL(origin);
    return parsedOrigin.host.toLowerCase() === expectedHost;
  } catch {
    return false;
  }
}

/** Build shared cookie attributes for setting or clearing the admin session. */
export function buildAdminCookieOptions(
  request: Request,
  maxAge: number,
): {
  httpOnly: true;
  sameSite: "lax";
  secure: boolean;
  path: "/";
  maxAge: number;
} {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttpsRequest(request),
    path: "/",
    maxAge,
  };
}
