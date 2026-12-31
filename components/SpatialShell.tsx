"use client";

import {
  AnimatePresence,
  motion,
  useReducedMotion,
} from "framer-motion";
import {
  Calculator,
  Calendar,
  CalendarCheck2,
  Clock,
  HeartPulse,
  LayoutGrid,
  Lock,
  MapPin,
  Megaphone,
  Moon,
  Phone,
  ReceiptText,
  Sun,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
} from "react";
import { BrandMark } from "@/components/BrandMark";
import { useClinicStore } from "@/components/ClinicStoreProvider";
import { PulseBars } from "@/components/MotionPrimitives";
import { SiteMenuButton, SiteNavDrawer } from "@/components/SiteNavDrawer";
import { useTheme } from "@/components/ThemeProvider";
import { VoiceAgentWidget } from "@/components/VoiceAgentWidget";
import { NAV_ITEMS, type SectionId } from "@/lib/clinic";
import {
  buildTelHref,
  formatLiveQueueText,
  getQueueTone,
} from "@/lib/clinicStore";
import { EASE, INSTANT, SPRING } from "@/lib/motion";
import {
  OPD_BOOK_INTENT_EVENT,
  evaluateOpdQueue,
  type OpdBookIntentDetail,
} from "@/lib/opdTime";
import { useIstClock } from "@/lib/useIstClock";

const NAV_ICONS: Record<SectionId, LucideIcon> = {
  overview: LayoutGrid,
  emi: Calculator,
  rates: ReceiptText,
  care: HeartPulse,
  book: CalendarCheck2,
  location: MapPin,
};

const EMERALD_DARK = "#10B981";
const EMERALD_LIGHT = "#059669";

/** Props for the primary SpatialShell application frame. */
export interface SpatialShellProps {
  /** Page sections composed inside the spatial viewport canvas. */
  children: ReactNode;
}

/**
 * Spatial cockpit shell providing the dual-mode ambient backdrop, sticky
 * floating top glass bar with live queue PulseBars, desktop vertical icon
 * rail with hover tooltips, and a 360px-safe mobile bottom glass dock.
 */
export function SpatialShell({ children }: SpatialShellProps) {
  const { isLight, toggleTheme } = useTheme();
  const { liveQueue, profile, queueSchedule } = useClinicStore();
  const reduced = useReducedMotion() === true;
  const [activeId, setActiveId] = useState<SectionId>("overview");
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const scrollLockUntil = useRef<number>(0);
  const menuTriggerRef = useRef<HTMLButtonElement>(null);

  const closeDrawer = useCallback(() => {
    setIsDrawerOpen(false);
  }, []);

  /**
   * Hydration-safe IST clock: SSR and the client's first render use a fixed
   * seed, then the real time is adopted in an effect and refreshed every 60s.
   */
  const istNow = useIstClock();
  const opdSnapshot = useMemo(
    () => evaluateOpdQueue(queueSchedule, istNow),
    [queueSchedule, istNow],
  );

  const showsScheduleBanner =
    opdSnapshot.showsScheduleBanner && Boolean(opdSnapshot.bannerLabel);
  const queueTone = showsScheduleBanner
    ? opdSnapshot.bannerTone === "upcoming"
      ? "upcoming"
      : opdSnapshot.bannerTone === "break"
        ? "busy"
        : "closed"
    : getQueueTone(liveQueue.statusLabel);
  const queueText =
    showsScheduleBanner && opdSnapshot.bannerLabel
      ? opdSnapshot.bannerLabel
      : formatLiveQueueText(liveQueue);
  const phoneHref = buildTelHref(profile.phoneDisplay);
  const noticeText = profile.noticeBanner.trim();
  const pulseAccent =
    queueTone === "closed"
      ? isLight
        ? "#E11D48"
        : "#FB7185"
      : queueTone === "busy"
        ? isLight
          ? "#D97706"
          : "#FBBF24"
        : queueTone === "upcoming"
          ? isLight
            ? "#0284C7"
            : "#38BDF8"
          : isLight
            ? EMERALD_LIGHT
            : EMERALD_DARK;
  const queuePillStyle =
    queueTone === "closed"
      ? {
          backgroundColor: isLight
            ? "rgba(244, 63, 94, 0.12)"
            : "rgba(244, 63, 94, 0.16)",
          borderTopColor: isLight
            ? "rgba(255, 255, 255, 0.9)"
            : "rgba(251, 113, 133, 0.4)",
          boxShadow: "0 10px 28px -10px rgba(244, 63, 94, 0.28)",
        }
      : queueTone === "busy"
        ? {
            backgroundColor: isLight
              ? "rgba(245, 158, 11, 0.13)"
              : "rgba(245, 158, 11, 0.16)",
            borderTopColor: isLight
              ? "rgba(255, 255, 255, 0.9)"
              : "rgba(251, 191, 36, 0.4)",
            boxShadow: "0 10px 28px -10px rgba(245, 158, 11, 0.28)",
          }
        : queueTone === "upcoming"
          ? {
              backgroundColor: isLight
                ? "rgba(14, 165, 233, 0.12)"
                : "rgba(14, 165, 233, 0.16)",
              borderTopColor: isLight
                ? "rgba(255, 255, 255, 0.92)"
                : "rgba(56, 189, 248, 0.42)",
              boxShadow: "0 10px 28px -10px rgba(14, 165, 233, 0.28)",
            }
          : undefined;
  const backdropTransition = reduced ? INSTANT : { duration: 0.4, ease: EASE };
  const pillTransition = reduced ? INSTANT : SPRING.entrance;

  useEffect(() => {
    const sections = NAV_ITEMS.map((item) =>
      document.getElementById(item.id),
    ).filter((el): el is HTMLElement => el !== null);

    if (sections.length === 0) return;

    const handleScroll = () => {
      if (Date.now() < scrollLockUntil.current) return;

      const atBottom =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 48;
      if (atBottom) {
        setActiveId("location");
        return;
      }

      const probeLine = Math.min(window.innerHeight * 0.34, 280);
      let current: SectionId = "overview";

      for (const section of sections) {
        const rect = section.getBoundingClientRect();
        if (rect.top <= probeLine) {
          current = section.id as SectionId;
        }
      }

      setActiveId(current);
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
    };
  }, []);

  const navigateTo = useCallback(
    (event: ReactMouseEvent<HTMLAnchorElement>, id: SectionId) => {
      const target = document.getElementById(id);
      if (!target) return;
      event.preventDefault();
      setActiveId(id);
      scrollLockUntil.current = Date.now() + 750;
      target.scrollIntoView({
        behavior: reduced ? "auto" : "smooth",
        block: "start",
      });
      if (window.location.hash !== `#${id}`) {
        window.history.replaceState(null, "", `#${id}`);
      }
    },
    [reduced],
  );

  /** Notify `#book` of the active OPD date/session intent and smooth-scroll to it. */
  const navigateToBook = useCallback(() => {
    const detail: OpdBookIntentDetail = {
      target: opdSnapshot.bookingTarget,
      preferredPeriod: opdSnapshot.preferredPeriod,
    };
    window.dispatchEvent(
      new CustomEvent<OpdBookIntentDetail>(OPD_BOOK_INTENT_EVENT, { detail }),
    );
    const target = document.getElementById("book");
    if (!target) return;
    setActiveId("book");
    scrollLockUntil.current = Date.now() + 750;
    target.scrollIntoView({
      behavior: reduced ? "auto" : "smooth",
      block: "start",
    });
    if (window.location.hash !== "#book") {
      window.history.replaceState(null, "", "#book");
    }
  }, [opdSnapshot.bookingTarget, opdSnapshot.preferredPeriod, reduced]);

  return (
    <div className="relative isolate flex min-h-screen flex-col overflow-x-clip">
      {/* Ambient dual-mode canvas backdrop with vibrant blurred color orbs */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        {/* Spatial Dark Mode luminous backdrop + ambient orbs */}
        <motion.div
          className="absolute inset-0 overflow-hidden"
          initial={false}
          animate={{ opacity: isLight ? 0 : 1 }}
          transition={backdropTransition}
          style={{
            backgroundColor: "#060B14",
            backgroundImage: [
              "radial-gradient(62% 48% at 50% -10%, rgba(14,165,233,0.16) 0%, transparent 72%)",
              "radial-gradient(48% 42% at 88% 18%, rgba(79,70,229,0.16) 0%, transparent 68%)",
              "radial-gradient(44% 40% at 8% 76%, rgba(16,185,129,0.12) 0%, transparent 70%)",
              "radial-gradient(40% 34% at 86% 78%, rgba(244,63,94,0.09) 0%, transparent 68%)",
            ].join(", "),
          }}
        >
          <div
            className="absolute -left-24 top-[-6%] h-[420px] w-[420px] rounded-full blur-[96px]"
            style={{ background: "rgba(14, 165, 233, 0.22)" }}
          />
          <div
            className="absolute right-[-6%] top-[14%] h-[460px] w-[460px] rounded-full blur-[110px]"
            style={{ background: "rgba(79, 70, 229, 0.22)" }}
          />
          <div
            className="absolute left-[18%] top-[52%] h-[380px] w-[380px] rounded-full blur-[110px]"
            style={{ background: "rgba(16, 185, 129, 0.14)" }}
          />
          <div
            className="absolute -bottom-24 right-[10%] h-[360px] w-[360px] rounded-full blur-[108px]"
            style={{ background: "rgba(244, 63, 94, 0.11)" }}
          />
        </motion.div>

        {/* Clinical Light Mode porcelain backdrop + soft multi-hue glass orbs */}
        <motion.div
          className="absolute inset-0 overflow-hidden"
          initial={false}
          animate={{ opacity: isLight ? 1 : 0 }}
          transition={backdropTransition}
          style={{
            backgroundColor: "#F8FAFC",
            backgroundImage:
              "linear-gradient(180deg, #FFFFFF 0%, #F8FAFC 48%, #F4F7FB 100%)",
          }}
        >
          <div
            className="absolute -left-20 top-[-4%] h-[440px] w-[440px] rounded-full blur-[90px]"
            style={{ background: "rgba(14, 165, 233, 0.22)" }}
          />
          <div
            className="absolute right-[-5%] top-[8%] h-[460px] w-[460px] rounded-full blur-[100px]"
            style={{ background: "rgba(79, 70, 229, 0.15)" }}
          />
          <div
            className="absolute left-[10%] top-[44%] h-[420px] w-[420px] rounded-full blur-[96px]"
            style={{ background: "rgba(16, 185, 129, 0.16)" }}
          />
          <div
            className="absolute bottom-[6%] right-[14%] h-[360px] w-[360px] rounded-full blur-[96px]"
            style={{ background: "rgba(244, 63, 94, 0.11)" }}
          />
          <div
            className="absolute -bottom-24 left-[36%] h-[340px] w-[340px] rounded-full blur-[96px]"
            style={{ background: "rgba(14, 165, 233, 0.14)" }}
          />
        </motion.div>
      </div>

      {/* Sticky floating top glass bar */}
      <header className="sticky top-0 z-40 px-2 pt-2.5 sm:px-4 sm:pt-3 xl:px-6">
        <div className="glass-2 mx-auto flex max-w-[1360px] items-center justify-between gap-2 rounded-2xl px-2 py-1.5 sm:px-4 sm:py-2 xl:grid xl:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] xl:rounded-full xl:px-3.5">
          {/* Left: Geometric monogram + studio title */}
          <a
            href="#overview"
            onClick={(event) => navigateTo(event, "overview")}
            className="spatial-focus flex min-h-11 min-w-0 shrink items-center gap-2 rounded-full pr-1.5 sm:gap-2.5"
            aria-label={`${profile.clinicFullName}, return to overview`}
          >
            <BrandMark className="h-7 w-7 shrink-0 sm:h-9 sm:w-9" />
            <div className="min-w-0">
              <p
                className="truncate text-[13px] font-semibold leading-tight tracking-[-0.02em] sm:text-[15px]"
                style={{ color: "var(--text-primary)" }}
              >
                {profile.clinicName}
              </p>
              <p
                className="truncate text-[10px] font-medium leading-tight sm:text-[11px]"
                style={{ color: "var(--text-tertiary)" }}
              >
                {profile.locationShort}
              </p>
            </div>
          </a>

          {/* Center (xl+): Live queue status pill or concise OPD schedule banner */}
          <div className="hidden justify-center xl:flex">
            {showsScheduleBanner ? (
              <button
                type="button"
                onClick={navigateToBook}
                aria-label={`${queueText}. Book an appointment`}
                className="glass-queue spatial-focus inline-flex min-h-11 cursor-pointer items-center gap-2.5 rounded-full px-4 py-2 transition-transform hover:scale-[1.01]"
                style={queuePillStyle}
              >
                <span
                  className="grid h-4 w-4 shrink-0 place-items-center"
                  style={{ color: pulseAccent }}
                  aria-hidden="true"
                >
                  <Clock size={15} strokeWidth={2.2} />
                </span>
                <span
                  className="whitespace-nowrap font-mono text-xs font-medium tabular-nums"
                  style={{ color: "var(--text-primary)" }}
                  aria-live="polite"
                >
                  {queueText}
                </span>
                <span
                  className="shrink-0 font-mono text-[10px] font-bold uppercase tracking-[0.08em]"
                  style={{ color: pulseAccent }}
                  aria-hidden="true"
                >
                  Book
                </span>
              </button>
            ) : (
              <div
                className="glass-queue inline-flex items-center gap-2.5 rounded-full px-4 py-2"
                style={queuePillStyle}
                role="status"
                aria-live="polite"
              >
                <PulseBars
                  active={queueTone === "open"}
                  level={queueTone === "busy" ? 0.56 : 0.84}
                  height={14}
                  bars={5}
                  accent={pulseAccent}
                  className="w-9 shrink-0"
                />
                <span
                  className="whitespace-nowrap font-mono text-xs font-medium tabular-nums"
                  style={{ color: "var(--text-primary)" }}
                >
                  {queueText}
                </span>
              </div>
            )}
          </div>

          {/* Right: Theme switcher, click-to-call link, and Book Slot CTA */}
          <div className="flex shrink-0 items-center justify-end gap-1 sm:gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                isLight
                  ? "Switch to Spatial Dark mode"
                  : "Switch to Clinical Light mode"
              }
              aria-pressed={isLight}
              title={isLight ? "Clinical Light mode" : "Spatial Dark mode"}
              className="spatial-focus relative inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full md:w-[88px] md:justify-between md:p-1"
              style={{
                backgroundColor: "var(--pill-track-bg)",
                borderTop: "1px solid var(--pill-track-spec)",
              }}
            >
              {/* Compact single morphing icon below md for 360px safety */}
              <span className="flex items-center justify-center md:hidden">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span
                    key={isLight ? "sun" : "moon"}
                    initial={reduced ? false : { opacity: 0, rotate: -30, scale: 0.72 }}
                    animate={{ opacity: 1, rotate: 0, scale: 1 }}
                    exit={reduced ? undefined : { opacity: 0, rotate: 30, scale: 0.72 }}
                    transition={reduced ? INSTANT : { duration: 0.18, ease: EASE }}
                    className="flex"
                    style={{ color: "var(--accent-primary)" }}
                  >
                    {isLight ? (
                      <Sun size={18} strokeWidth={2} />
                    ) : (
                      <Moon size={18} strokeWidth={2} />
                    )}
                  </motion.span>
                </AnimatePresence>
              </span>

              {/* Dual-icon sliding capsule toggle on md+ */}
              <span
                aria-hidden="true"
                className="relative hidden h-9 w-full items-center md:flex"
              >
                <motion.span
                  className="absolute left-0 top-0 h-9 w-10 rounded-full"
                  initial={false}
                  animate={{ x: isLight ? 40 : 0 }}
                  transition={pillTransition}
                  style={{
                    backgroundColor: "var(--pill-thumb-bg)",
                    borderTop: "1px solid var(--pill-thumb-spec)",
                    boxShadow: isLight
                      ? "0 2px 6px rgba(15,23,42,0.12)"
                      : "0 0 12px rgba(56,189,248,0.22)",
                  }}
                />
                <span
                  className="relative z-10 flex h-9 w-10 items-center justify-center transition-colors"
                  style={{
                    color: isLight
                      ? "var(--text-tertiary)"
                      : "var(--accent-primary)",
                  }}
                >
                  <Moon size={16} strokeWidth={2} />
                </span>
                <span
                  className="relative z-10 flex h-9 w-10 items-center justify-center transition-colors"
                  style={{
                    color: isLight
                      ? "var(--accent-primary)"
                      : "var(--text-tertiary)",
                  }}
                >
                  <Sun size={16} strokeWidth={2} />
                </span>
              </span>
            </button>

            <a
              href={phoneHref}
              aria-label={`Call ${profile.clinicName} at ${profile.phoneDisplay}`}
              title={profile.phoneDisplay}
              className="spatial-focus inline-flex h-11 w-11 shrink-0 items-center justify-center gap-2 rounded-full transition-colors xl:w-auto xl:px-3.5"
              style={{
                backgroundColor: "var(--pill-track-bg)",
                borderTop: "1px solid var(--pill-track-spec)",
                color: "var(--text-primary)",
              }}
            >
              <Phone
                size={16}
                strokeWidth={2}
                style={{ color: "var(--accent-emerald)" }}
              />
              <span className="hidden whitespace-nowrap font-mono text-xs font-medium tabular-nums xl:inline">
                {profile.phoneDisplay}
              </span>
            </a>

            <Link
              href="/admin"
              aria-label="Open Clinic Admin Console"
              title="Clinic Admin"
              className="spatial-focus hidden h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-[var(--surface-hover)] sm:inline-flex"
              style={{
                backgroundColor: "var(--pill-track-bg)",
                borderTop: "1px solid var(--pill-track-spec)",
                color: "var(--text-secondary)",
              }}
            >
              <Lock size={15} strokeWidth={2} aria-hidden="true" />
            </Link>

            <motion.a
              href="#book"
              onClick={(event) => navigateTo(event, "book")}
              whileTap={reduced ? undefined : { scale: 0.96 }}
              transition={SPRING.pop}
              className="cta-primary spatial-focus hidden h-11 shrink-0 items-center justify-center gap-1.5 rounded-full px-3 text-xs font-semibold whitespace-nowrap sm:inline-flex sm:px-4 sm:text-[13px]"
            >
              <Calendar
                size={15}
                strokeWidth={2}
                className="hidden sm:inline-block"
              />
              <span>Book Slot</span>
            </motion.a>

            <SiteMenuButton
              open={isDrawerOpen}
              onClick={() => setIsDrawerOpen(true)}
              buttonRef={menuTriggerRef}
            />
          </div>
        </div>

        {/* Mobile / tablet compact live queue pill or OPD schedule banner (< xl) */}
        <div className="mt-2 flex justify-center xl:hidden">
          {showsScheduleBanner ? (
            <button
              type="button"
              onClick={navigateToBook}
              aria-label={`${queueText}. Book an appointment`}
              className="glass-queue spatial-focus inline-flex min-h-11 max-w-full cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-2 sm:gap-2 sm:px-3.5"
              style={queuePillStyle}
            >
              <span
                className="grid h-4 w-4 shrink-0 place-items-center"
                style={{ color: pulseAccent }}
                aria-hidden="true"
              >
                <Clock size={14} strokeWidth={2.2} />
              </span>
              <span
                className="truncate font-mono text-[10.5px] font-medium tabular-nums sm:text-xs"
                style={{ color: "var(--text-primary)" }}
                aria-live="polite"
              >
                {queueText}
              </span>
              <span
                className="shrink-0 font-mono text-[10px] font-bold uppercase tracking-[0.08em]"
                style={{ color: pulseAccent }}
                aria-hidden="true"
              >
                Book
              </span>
            </button>
          ) : (
            <div
              className="glass-queue inline-flex max-w-full items-center gap-2 rounded-full px-3 py-1.5"
              style={queuePillStyle}
              role="status"
              aria-live="polite"
            >
              <PulseBars
                active={queueTone === "open"}
                level={queueTone === "busy" ? 0.56 : 0.84}
                height={12}
                bars={5}
                accent={pulseAccent}
                className="w-9 shrink-0"
              />
              <span
                className="truncate font-mono text-[11px] font-medium tabular-nums sm:text-xs"
                style={{ color: "var(--text-primary)" }}
              >
                {queueText}
              </span>
            </div>
          )}
        </div>

        {/* Optional clinic-wide notice banner managed from /admin */}
        <AnimatePresence initial={false}>
          {noticeText ? (
            <motion.div
              key="clinic-notice-banner"
              initial={reduced ? false : { opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? undefined : { opacity: 0, y: -6 }}
              transition={reduced ? INSTANT : { duration: 0.2, ease: EASE }}
              className="mx-auto mt-2 flex max-w-[1360px] justify-center"
            >
              <div
                role="note"
                className="glass-3 inline-flex max-w-full items-center gap-2 rounded-2xl px-3.5 py-2 text-center sm:rounded-full"
                style={{ color: "var(--text-primary)" }}
              >
                <Megaphone
                  size={14}
                  strokeWidth={2.2}
                  className="shrink-0"
                  style={{ color: "var(--accent-primary)" }}
                  aria-hidden="true"
                />
                <span className="text-xs font-medium leading-snug">
                  {noticeText}
                </span>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </header>

      {/* Desktop left floating vertical frosted glass icon rail */}
      <nav
        aria-label="Section navigation"
        className="glass-2 fixed left-5 top-1/2 z-40 hidden -translate-y-1/2 flex-col items-center gap-1 rounded-[30px] p-1.5 lg:flex"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = NAV_ICONS[item.id];
          const isActive = activeId === item.id;
          return (
            <a
              key={item.id}
              href={`#${item.id}`}
              onClick={(event) => navigateTo(event, item.id)}
              aria-label={item.ariaLabel}
              aria-current={isActive ? "location" : undefined}
              className="spatial-focus group relative flex h-11 w-11 items-center justify-center rounded-full transition-colors"
              style={{
                color: isActive ? "#FFFFFF" : "var(--text-secondary)",
              }}
            >
              {isActive ? (
                <motion.span
                  layoutId="rail-active-pill"
                  transition={pillTransition}
                  className="absolute inset-0 rounded-full"
                  style={{
                    background: "var(--grad-brand)",
                    boxShadow: "0 8px 22px -6px rgba(14, 165, 233, 0.52)",
                  }}
                />
              ) : null}
              <Icon
                size={19}
                strokeWidth={isActive ? 2.15 : 1.75}
                className="relative z-10 transition-transform duration-150 group-hover:scale-105"
              />
              <span
                role="tooltip"
                className="pointer-events-none absolute left-[calc(100%+12px)] z-50 whitespace-nowrap rounded-xl px-2.5 py-1.5 text-xs font-medium text-slate-50 opacity-0 shadow-lg transition-[opacity,transform] duration-150 -translate-x-1 group-hover:translate-x-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:opacity-100"
                style={{
                  backgroundColor: "var(--tooltip-bg)",
                  borderTop: "1px solid rgba(255,255,255,0.16)",
                }}
              >
                {item.label}
              </span>
            </a>
          );
        })}
      </nav>

      {/* Main viewport canvas cleared for header, desktop rail, and mobile dock */}
      <main className="relative z-10 mx-auto w-full min-w-0 max-w-[1280px] flex-1 px-4 pt-6 pb-28 sm:px-5 sm:pt-7 lg:pl-24 lg:pr-8 lg:pb-12 xl:px-24">
        {children}
      </main>

      {/* Mobile bottom floating glass dock (360px-safe, zero overflow) */}
      <nav
        aria-label="Mobile section navigation"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden"
      >
        <div className="glass-2 pointer-events-auto grid w-full max-w-[420px] grid-cols-6 rounded-full p-1">
          {NAV_ITEMS.map((item) => {
            const Icon = NAV_ICONS[item.id];
            const isActive = activeId === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={(event) => navigateTo(event, item.id)}
                aria-label={item.ariaLabel}
                aria-current={isActive ? "location" : undefined}
                className="spatial-focus relative flex min-h-11 min-w-0 flex-col items-center justify-center gap-0.5 rounded-full px-0.5 py-1 transition-colors"
                style={{
                  color: isActive ? "#FFFFFF" : "var(--text-secondary)",
                }}
              >
                {isActive ? (
                  <motion.span
                    layoutId="dock-active-pill"
                    transition={pillTransition}
                    className="absolute inset-0 rounded-full"
                    style={{
                      background: "var(--grad-brand)",
                      boxShadow: "0 6px 18px -5px rgba(14, 165, 233, 0.5)",
                    }}
                  />
                ) : null}
                <Icon
                  size={17}
                  strokeWidth={isActive ? 2.2 : 1.75}
                  className="relative z-10 shrink-0"
                />
                <span className="relative z-10 max-w-full truncate text-[10px] font-medium leading-none tracking-[-0.01em]">
                  {item.label}
                </span>
              </a>
            );
          })}
        </div>
      </nav>
      <SiteNavDrawer
        open={isDrawerOpen}
        onClose={closeDrawer}
        returnFocusRef={menuTriggerRef}
      />

      {/* Floating AI voice receptionist launcher (iframe loads on open) */}
      <VoiceAgentWidget />
    </div>
  );
}
