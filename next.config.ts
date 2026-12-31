import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

/**
 * Origin of the hosted VoiceDesk AI public voice widget. Its `<script>`
 * (widget.js), its sandboxed `/widget-frame` iframe, its `fetch` of
 * `/api/widget/config`, and the Cloudflare Turnstile challenge (used when
 * `turnstile_required` is enabled on the widget) all come from these
 * hosts, so script-src / frame-src / connect-src and Permissions-Policy
 * must allow them.
 */
const voiceDeskOrigin = new URL(
  process.env.NEXT_PUBLIC_VOICEDESK_URL ||
    "https://voicedesk-ai-production-15fd93fd.up.railway.app",
).origin;

const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' ${voiceDeskOrigin}${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self'",
  `connect-src 'self' ${voiceDeskOrigin} https://challenges.cloudflare.com`,
  `frame-src 'self' ${voiceDeskOrigin} https://challenges.cloudflare.com`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
  {
    key: "X-Frame-Options",
    value: "DENY",
  },
  {
    key: "X-Content-Type-Options",
    value: "nosniff",
  },
  {
    key: "Referrer-Policy",
    value: "strict-origin-when-cross-origin",
  },
  {
    key: "Permissions-Policy",
    // Allow microphone for same-origin and VoiceDesk's cross-origin
    // sandboxed widget-frame iframe (`allow="microphone"`). Structured-header
    // syntax requires a parenthesized inner list with quoted origin URLs.
    // Camera/geolocation stay blocked site-wide.
    value: `camera=(), microphone=(self "${voiceDeskOrigin}"), geolocation=()`,
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
  {
    key: "Content-Security-Policy",
    value: contentSecurityPolicy,
  },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
      {
        source: "/admin",
        headers: [
          {
            key: "X-Robots-Tag",
            value: "noindex, nofollow",
          },
        ],
      },
      {
        source: "/admin/:path*",
        headers: [
          {
            key: "X-Robots-Tag",
            value: "noindex, nofollow",
          },
        ],
      },
      {
        source: "/review",
        headers: [
          {
            key: "X-Robots-Tag",
            value: "noindex, nofollow",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
