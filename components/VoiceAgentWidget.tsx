"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  AudioLines,
  CircleAlert,
  Languages,
  LoaderCircle,
  Mic2,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useTheme } from "@/components/ThemeProvider";
import { EASE, INSTANT, SPRING } from "@/lib/motion";
import { isValidCareLanguage, type CareLanguage } from "@/lib/postOpGuides";

/**
 * Map the site's active tri-lingual code (`en` | `mr` | `hi`) to the BCP-47
 * tag the voice agent's `/widget` expects. Anything else falls back to
 * `en-IN`.
 */
function toWidgetLang(lang: CareLanguage): string {
  switch (lang) {
    case "mr":
      return "mr-IN";
    case "hi":
      return "hi-IN";
    case "en":
    default:
      return "en-IN";
  }
}

/**
 * Widget copy in each of the three supported site languages. The launcher
 * pill and drawer stay subtle and clinic-appropriate; when no language is
 * exposed by the host page we fall back to English copy.
 */
const WIDGET_COPY: Record<CareLanguage, { pill: string; drawerTitle: string; note: string }> = {
  en: {
    pill: "Talk to the AI Receptionist",
    drawerTitle: "AI Receptionist",
    note: "Our voice assistant can answer questions and book your visit. Tap to start.",
  },
  hi: {
    pill: "AI रिसेप्शनिस्ट से बात करें",
    drawerTitle: "AI रिसेप्शनिस्ट",
    note: "हमारा वॉयस असिस्टेंट सवाल जवाब कर सकता है और अपॉइंटमेंट बुक कर सकता है। शुरू करने के लिए टैप करें।",
  },
  mr: {
    pill: "AI रिसेप्शनिस्टशी बोला",
    drawerTitle: "AI रिसेप्शनिस्ट",
    note: "आमचा व्हॉइस सहायक प्रश्नांची उत्तरे देतो आणि तुमची भेट बुक करू शकतो. सुरू करण्यासाठी टिचा.",
  },
};

/** Props for the floating AI voice-agent launcher. */
export interface VoiceAgentWidgetProps {
  /**
   * Active site language. When the host page exposes its language context,
   * pass it so the pill copy + widget iframe `lang` follow along. Omit for
   * English-default behaviour.
   */
  language?: CareLanguage;

  /**
   * True when the host page renders a sticky bottom bar on desktop too
   * (care guide, treatments, about). The pill then keeps its raised
   * bottom offset at `lg`; the home page's dock is mobile-only, so leave
   * this unset there.
   */
  stickyBarOnDesktop?: boolean;

  /**
   * True when the host page has NO bottom bar at any viewport (e.g.
   * `/review`), so the pill floats in the corner instead of clearing a
   * bar.
   */
  freeFloating?: boolean;
}

/**
 * Compact, floating "Talk to AI Receptionist" launcher for public clinic
 * pages. Mount on pages that have their own sticky bottom bar (main site
 * dock, care guide, treatments, about) so the pill sits above it without
 * overlapping; on `/review` (no bottom bar) it just floats low.
 *
 * The button opens a sleek drawer that embeds the voice agent's `/widget`
 * iframe. The iframe is only mounted while open to avoid an extra network
 * round-trip on every page load, and a friendly note is shown if the local
 * agent isn't reachable.
 */
export function VoiceAgentWidget({
  language,
  stickyBarOnDesktop = false,
  freeFloating = false,
}: VoiceAgentWidgetProps) {
  const { isLight } = useTheme();
  const reduced = useReducedMotion() === true;
  const [open, setOpen] = useState(false);
  const [iframeStatus, setIframeStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const [retryKey, setRetryKey] = useState(0);

  const lang: CareLanguage = isValidCareLanguage(language) ? language : "en";
  const copy = WIDGET_COPY[lang];
  const widgetLang = toWidgetLang(lang);
  /** Devanagari copy (Hindi / Marathi) uses the site's Devanagari font class. */
  const devaClass = lang !== "en" ? "font-devanagari" : "";

  const agentUrl = process.env.NEXT_PUBLIC_VOICE_AGENT_URL ?? "http://127.0.0.1:8000";
  const clinicName = process.env.NEXT_PUBLIC_CLINIC_NAME ?? "Aarogya Dental & Implant Studio";

  /** Fully-qualified iframe URL, memoized so the drawer remounts only on retry. */
  const widgetSrc = useMemo(() => {
    const encoded = encodeURIComponent(clinicName);
    return `${agentUrl}/widget?niche=dental&lang=${widgetLang}&business=${encoded}&speaker=ritu&pace=0.98`;
  }, [agentUrl, clinicName, widgetLang]);

  const drawerTransition = reduced ? INSTANT : { duration: 0.28, ease: EASE };

  /**
   * Reachability watchdog: an iframe's `load` event fires even when the
   * navigation fails, so we additionally ping the agent's base URL with a
   * no-cors fetch. A connection-refused (agent not running) rejects; an
   * opaque CORS-blocked response (agent IS running) resolves. The result
   * drives the "cannot load / retry" state inside the drawer.
   * `setIframeStatus("loading")` is triggered by the open/retry handlers,
   * not here, so the effect only subscribes to the network.
   */
  useEffect(() => {
    if (!open) return;

    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 8000);
    let settled = false;

    void fetch(agentUrl, {
      method: "HEAD",
      mode: "no-cors",
      cache: "no-store",
      signal: controller.signal,
    })
      .then(() => {
        if (settled) return;
        settled = true;
        setIframeStatus("ready");
      })
      .catch(() => {
        if (settled || controller.signal.aborted) return;
        settled = true;
        setIframeStatus("error");
      })
      .finally(() => window.clearTimeout(timer));

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [open, retryKey, agentUrl]);

  const closeDrawer = () => setOpen(false);

  // Close on Escape while the drawer is open.
  useEffect(() => {
    if (!open) return;
    const handler = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open]);

  const iframeBg = isLight ? "#FFFFFF" : "#0A1120";

  /**
   * Vertical placement of the launcher pill:
   * - freeFloating: host page has no bottom bar at any viewport (`/review`);
   *   the pill sits low in the corner.
   * - mobile: every other public page carries a bottom bar (site dock /
   *   sticky action bar), so the pill floats ~96px above the bottom edge
   *   and never overlaps the dock.
   * - sm–lg: the same sticky bars stay, ~88px clears them.
   * - lg+: only pages flagged `stickyBarOnDesktop` keep a bottom bar on
   *   desktop; there the pill stays raised, on the home page (mobile dock
   *   only) it settles lower to the corner.
   */
  const pillPlacement = freeFloating
    ? "bottom-4 sm:bottom-6"
    : stickyBarOnDesktop
      ? "bottom-[96px] sm:bottom-[88px]"
      : "bottom-[96px] sm:bottom-[88px] lg:bottom-6";

  return (
    <>
      {/* Floating launcher pill — bottom-right, raised above any page's sticky bar. */}
      <div
        className={`pointer-events-none fixed z-40 flex flex-col items-end right-3 sm:right-5 ${pillPlacement}`}
      >
        <motion.button
          type="button"
          aria-expanded={open}
          aria-haspopup="dialog"
          onClick={() => {
            const next = !open;
            if (next) setIframeStatus("loading");
            setOpen(next);
          }}
          initial={false}
          animate={open ? { scale: 0.96 } : { scale: 1 }}
          transition={reduced ? INSTANT : SPRING.pop}
          className="spatial-focus cta-primary pointer-events-auto inline-flex min-h-12 cursor-pointer items-center gap-2 rounded-full px-4 py-2.5 text-[13px] font-bold sm:px-5 sm:text-sm"
        >
          <span
            className="grid h-7 w-7 shrink-0 place-items-center rounded-full"
            style={{
              backgroundColor: "rgba(255,255,255,0.22)",
            }}
            aria-hidden="true"
          >
            {open ? (
              <X size={16} strokeWidth={2.4} />
            ) : (
              <Mic2 size={15} strokeWidth={2.3} />
            )}
          </span>
          <span
            lang={lang}
            className={`max-w-[180px] truncate leading-tight sm:max-w-none sm:whitespace-nowrap ${devaClass}`}
          >
            {copy.pill}
          </span>
        </motion.button>
      </div>

      {/* Drawer / modal */}
      <AnimatePresence initial={false}>
        {open ? (
          <>
            {/* Scrim */}
            <motion.div
              key="va-scrim"
              aria-hidden="true"
              initial={reduced ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={reduced ? undefined : { opacity: 0 }}
              transition={drawerTransition}
              onClick={closeDrawer}
              className="fixed inset-0 z-40"
              style={{
                backgroundColor: isLight ? "rgba(15,23,42,0.42)" : "rgba(3,7,18,0.62)",
              }}
            />

            {/* Panel */}
            <motion.div
              key="va-panel"
              role="dialog"
              aria-modal="true"
              aria-label={copy.drawerTitle}
              initial={reduced ? false : { opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? undefined : { opacity: 0, y: 24 }}
              transition={drawerTransition}
              className="pointer-events-auto fixed inset-x-0 bottom-0 z-50 flex flex-col px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:inset-x-auto sm:right-5 sm:bottom-6 sm:w-[400px] lg:right-7"
            >
              <div
                className="glass-2 flex max-h-[82vh] flex-col overflow-hidden rounded-[20px] sm:rounded-[22px]"
                style={{
                  borderTop: "1px solid var(--glass-2-spec)",
                  boxShadow: "0 24px 60px -20px rgba(2,6,23,0.6)",
                }}
              >
                {/* Drawer header */}
                <div className="flex items-center gap-2.5 px-4 py-3">
                  <span
                    className="grid h-9 w-9 shrink-0 place-items-center rounded-full"
                    style={{
                      backgroundColor: "var(--cat-imp-bg)",
                      color: "var(--cat-imp-text)",
                    }}
                    aria-hidden="true"
                  >
                    <AudioLines size={17} strokeWidth={2.1} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p
                      lang={lang}
                      className={`truncate text-[14px] font-bold tracking-[-0.01em] ${devaClass}`}
                      style={{ color: "var(--text-primary)" }}
                    >
                      {copy.drawerTitle}
                    </p>
                    <p
                      className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em]"
                      style={{ color: "var(--text-tertiary)" }}
                    >
                      {widgetLang}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={closeDrawer}
                    aria-label="Close the AI receptionist"
                    className="spatial-focus inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full"
                    style={{
                      backgroundColor: "var(--surface-inset-bg)",
                      borderTop: "1px solid var(--surface-hairline)",
                      color: "var(--text-secondary)",
                    }}
                  >
                    <X size={17} strokeWidth={2.2} aria-hidden="true" />
                  </button>
                </div>

                {/* Subtle note under the header */}
                <p
                  lang={lang}
                  className={`px-4 pb-2.5 text-xs leading-relaxed ${devaClass}`}
                  style={{ color: "var(--text-secondary)" }}
                >
                  {copy.note}
                </p>

                {/* Iframe mount + status overlay */}
                <div
                  className="relative flex-1"
                  style={{ minHeight: "52vh", backgroundColor: iframeBg }}
                >
                  <iframe
                    key={retryKey}
                    src={widgetSrc}
                    title={`${copy.drawerTitle} (voice agent)`}
                    allow="microphone; autoplay; clipboard-write"
                    onLoad={() => setIframeStatus("ready")}
                    className="h-full w-full border-0"
                    style={{ backgroundColor: iframeBg }}
                  />

                  <AnimatePresence>
                    {iframeStatus === "loading" ? (
                      <motion.div
                        key="va-loading"
                        initial={reduced ? false : { opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={drawerTransition}
                        className="absolute inset-0 grid place-items-center"
                      >
                        <div className="flex flex-col items-center gap-2.5">
                          <LoaderCircle
                            size={26}
                            strokeWidth={2}
                            className="animate-spin"
                            style={{ color: "var(--accent-primary)" }}
                            aria-hidden="true"
                          />
                          <p
                            className="font-mono text-[11px] font-semibold uppercase tracking-[0.1em]"
                            style={{ color: "var(--text-tertiary)" }}
                          >
                            Connecting…
                          </p>
                        </div>
                      </motion.div>
                    ) : null}

                    {iframeStatus === "error" ? (
                      <motion.div
                        key="va-error"
                        initial={reduced ? false : { opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={drawerTransition}
                        className="absolute inset-0 grid place-items-center px-5 text-center"
                      >
                        <div className="flex max-w-[300px] flex-col items-center gap-3">
                          <span
                            className="grid h-11 w-11 place-items-center rounded-full"
                            style={{
                              backgroundColor: "var(--cat-imp-bg)",
                              color: "var(--cat-imp-text)",
                            }}
                            aria-hidden="true"
                          >
                            <CircleAlert size={20} strokeWidth={2} />
                          </span>
                          <p
                            className="text-[13px] font-semibold leading-snug"
                            style={{ color: "var(--text-primary)" }}
                          >
                            The local voice agent is not reachable yet.
                          </p>
                          <p
                            className="text-xs leading-relaxed"
                            style={{ color: "var(--text-secondary)" }}
                          >
                            Make sure the agent is running, then try again.
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              setIframeStatus("loading");
                              setRetryKey((prev) => prev + 1);
                            }}
                            className="spatial-focus inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full px-4 text-xs font-bold"
                            style={{
                              backgroundColor: "var(--surface-inset-bg)",
                              borderTop: "1px solid var(--surface-hairline)",
                              color: "var(--text-primary)",
                            }}
                          >
                            <Languages size={14} strokeWidth={2.2} aria-hidden="true" />
                            <span>Retry</span>
                          </button>
                        </div>
                      </motion.div>
                    ) : null}
                  </AnimatePresence>
                </div>
              </div>
            </motion.div>
          </>
        ) : null}
      </AnimatePresence>
    </>
  );
}
