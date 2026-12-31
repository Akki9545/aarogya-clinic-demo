import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

/**
 * Origin of the local AI Voice Agent. The public widget embeds its `/widget`
 * iframe on clinic pages and pings its base URL for reachability, so both
 * must be whitelisted in the site's CSP / Permissions-Policy headers.
 */
const voiceAgentOrigin =
  process.env.NEXT_PUBLIC_VOICE_AGENT_URL || "http://127.0.0.1:8000";

/**
 * Origin of the hosted VoiceDesk AI public voice widget. Its `<script>`
 * (widget.js), its sandboxed `/widget-frame` iframe, its `fetch` of
 * `/api/widget/config`, and the Cloudflare Turnstile challenge (used when
 * `turnstile_required` is enabled on the widget) all come from these
 * hosts, so script-src / frame-src / connect-src must allow them.
 */
const voiceDeskOrigin =
  process.env.NEXT_PUBLIC_VOICEDESK_URL ||
  "https://voicedesk-ai-production-15fd93fd.up.railway.app";

/**
 * `host:port` form of the VoiceDesk origin, for the `Permissions-Policy`
 * origin list (which takes bare hosts, not URLs).
 */
const voiceDeskHost = new URL(voiceDeskOrigin).host;

const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' ${voiceDeskOrigin}${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self'",
  `connect-src 'self' ${voiceAgentOrigin} ${voiceDeskOrigin} https://challenges.cloudflare.com`,
  `frame-src 'self' ${voiceAgentOrigin} ${voiceDeskOrigin} https://challenges.cloudflare.com`,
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
    // Microphone must stay allowed for the embedded voice-agent widget
    // (its iframe requests `allow="microphone"`). VoiceDesk's cross-origin
    // sandboxed widget-frame needs its origin listed here too — a
    // cross-origin iframe can only get mic permission when its own origin
    // is allowed. Camera/geolocation stay blocked site-wide.
    value: `camera=(), microphone=self ${voiceDeskHost}, geolocation=()`,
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
