"use client";

import { usePathname } from "next/navigation";
import Script from "next/script";
import { useEffect } from "react";

const DEFAULT_VOICEDESK_URL =
  "https://voicedesk-ai-production-15fd93fd.up.railway.app";
const DEFAULT_CLIENT_SLUG = "dental-clinic";

/** Locate the VoiceDesk floating widget's Shadow DOM host element, if present. */
function findWidgetHost(): HTMLElement | null {
  if (typeof document === "undefined" || !document.body) return null;
  for (const el of document.body.children) {
    if (
      el instanceof HTMLElement &&
      el.tagName === "DIV" &&
      el.shadowRoot?.querySelector(".fab")
    ) {
      return el;
    }
  }
  return null;
}

/**
 * Loads the 1-line dynamic VoiceDesk AI widget script on public clinic pages
 * and skips/hides it on `/admin` routes so it never overlaps admin controls.
 * All widget branding and behavior are controlled remotely by VoiceDesk DB.
 */
export function VoiceDeskWidget() {
  const pathname = usePathname();
  const isAdminRoute = pathname?.startsWith("/admin") ?? false;

  useEffect(() => {
    const host = findWidgetHost();
    if (host) {
      host.style.display = isAdminRoute ? "none" : "";
    }
  }, [isAdminRoute]);

  if (isAdminRoute) {
    return null;
  }

  const baseUrl = (
    process.env.NEXT_PUBLIC_VOICEDESK_URL || DEFAULT_VOICEDESK_URL
  ).replace(/\/+$/, "");
  const clientSlug =
    (process.env.NEXT_PUBLIC_VOICEDESK_CLIENT_SLUG || DEFAULT_CLIENT_SLUG).trim() ||
    DEFAULT_CLIENT_SLUG;
  const widgetSrc = `${baseUrl}/widget.js?client=${encodeURIComponent(clientSlug)}`;

  return (
    <>
      <Script
        id="voicedesk"
        src={widgetSrc}
        strategy="afterInteractive"
        async
      />
      <Script
        id="voicedesk-offset"
        src="/voicedesk-offset.js"
        strategy="afterInteractive"
      />
    </>
  );
}
