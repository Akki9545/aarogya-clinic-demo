"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowUpRight,
  CalendarCheck2,
  Check,
  Contact,
  Crosshair,
  HeartPulse,
  Home,
  Menu,
  Phone,
  ScanLine,
  ShieldCheck,
  Smile,
  Stethoscope,
  X,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";
import { BrandMark } from "@/components/BrandMark";
import { useClinicStore } from "@/components/ClinicStoreProvider";
import { buildTelHref } from "@/lib/clinicStore";
import { EASE, INSTANT, SPRING } from "@/lib/motion";
import type { TreatmentId } from "@/lib/treatments";
import { TREATMENTS_SEO } from "@/lib/treatmentsSeo";
import { downloadClinicVCard } from "@/lib/vcard";

const DRAWER_ID = "site-nav-drawer";

const TREATMENT_ICONS: Record<TreatmentId, LucideIcon> = {
  implants: Crosshair,
  rct: ShieldCheck,
  aligners: Smile,
  cbct: ScanLine,
};

const subscribeNoop = () => () => {};
const getClientMounted = () => true;
const getServerMounted = () => false;

/** Props for the compact 3-line top-bar navigation menu button. */
export interface SiteMenuButtonProps {
  /** Whether the slide-out navigation drawer is currently open. */
  open: boolean;
  /** Click handler that opens the navigation drawer. */
  onClick: () => void;
  /** Optional ref forwarded to the button so closing restores focus. */
  buttonRef?: RefObject<HTMLButtonElement | null>;
  /** Optional extra class names for layout placement. */
  className?: string;
}

/**
 * Subtle, 360px-safe 44px tap-target 3-line menu trigger button synced to
 * `SiteNavDrawer` via `aria-expanded` and `aria-controls`.
 */
export function SiteMenuButton({
  open,
  onClick,
  buttonRef,
  className = "",
}: SiteMenuButtonProps) {
  const reduced = useReducedMotion() === true;

  return (
    <motion.button
      ref={buttonRef}
      type="button"
      onClick={onClick}
      whileTap={reduced ? undefined : { scale: 0.94 }}
      transition={SPRING.pop}
      aria-label="Open navigation menu"
      aria-expanded={open}
      aria-controls={DRAWER_ID}
      title="Menu"
      className={`spatial-focus inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors hover:bg-[var(--surface-hover)] ${className}`}
      style={{
        backgroundColor: "var(--pill-track-bg)",
        borderTop: "1px solid var(--pill-track-spec)",
        color: "var(--text-primary)",
      }}
    >
      <Menu size={19} strokeWidth={2.05} aria-hidden="true" />
    </motion.button>
  );
}

/** Props for the Spatial Dark/Light slide-out navigation drawer. */
export interface SiteNavDrawerProps {
  /** Controls drawer visibility. */
  open: boolean;
  /** Called on close button click, backdrop click, Escape key, or navigation. */
  onClose: () => void;
  /** Optional ref to the trigger button that receives focus when closing. */
  returnFocusRef?: RefObject<HTMLButtonElement | null>;
}

/**
 * Public slide-out navigation drawer portaled to `document.body` so it clears
 * sticky header stacking contexts cleanly. Live-syncs clinic name, doctor
 * name, phone, and vCard via `ClinicStoreProvider`. Deliberately omits `/admin`
 * and `/review` routes from public navigation.
 */
export function SiteNavDrawer({
  open,
  onClose,
  returnFocusRef,
}: SiteNavDrawerProps) {
  const { profile } = useClinicStore();
  const pathname = usePathname();
  const reduced = useReducedMotion() === true;
  const isMounted = useSyncExternalStore(
    subscribeNoop,
    getClientMounted,
    getServerMounted,
  );

  const [justSaved, setJustSaved] = useState(false);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const wasOpenRef = useRef(false);
  const savedTimerRef = useRef<number | null>(null);

  const phoneHref = buildTelHref(profile.phoneDisplay);

  const handleSaveContact = useCallback(() => {
    downloadClinicVCard(profile);
    setJustSaved(true);
    if (savedTimerRef.current !== null) {
      window.clearTimeout(savedTimerRef.current);
    }
    savedTimerRef.current = window.setTimeout(() => setJustSaved(false), 2000);
  }, [profile]);

  useEffect(() => {
    return () => {
      if (savedTimerRef.current !== null) {
        window.clearTimeout(savedTimerRef.current);
      }
    };
  }, []);

  // Body scroll lock, Escape key handling, and focus management while open.
  useEffect(() => {
    if (!open) {
      if (wasOpenRef.current) {
        wasOpenRef.current = false;
        returnFocusRef?.current?.focus();
      }
      return;
    }

    wasOpenRef.current = true;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusTimer = window.setTimeout(() => {
      closeButtonRef.current?.focus();
    }, 0);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onClose, returnFocusRef]);

  if (!isMounted) {
    return null;
  }

  const backdropTransition = reduced
    ? INSTANT
    : { duration: 0.2, ease: EASE };
  const panelTransition = reduced ? INSTANT : SPRING.entrance;

  const isHomeActive = pathname === "/";
  const isAboutActive = pathname === "/about";
  const isCareActive = pathname === "/care";

  return createPortal(
    <AnimatePresence>
      {open ? (
        <div
          key="site-nav-drawer-root"
          className="fixed inset-0 z-[80] flex justify-end"
          role="presentation"
        >
          {/* Blurred backdrop overlay — click outside closes */}
          <motion.div
            initial={reduced ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0 }}
            transition={backdropTransition}
            onClick={onClose}
            aria-hidden="true"
            className="fixed inset-0 bg-slate-950/55 backdrop-blur-sm"
          />

          {/* Right slide-out glass drawer panel (360px-safe width) */}
          <motion.aside
            id={DRAWER_ID}
            role="dialog"
            aria-modal="true"
            aria-label="Site navigation menu"
            initial={reduced ? false : { x: "100%" }}
            animate={{ x: 0 }}
            exit={reduced ? undefined : { x: "100%" }}
            transition={panelTransition}
            className="glass-2 relative z-10 flex h-full w-[min(88vw,348px)] max-w-full flex-col overflow-x-hidden shadow-2xl"
            style={{
              borderTop: "none",
              borderLeft: "1px solid var(--glass-2-spec)",
            }}
          >
            {/* Header: Live Clinic Name & Doctor Name + Close button */}
            <div
              className="flex shrink-0 items-center justify-between gap-2.5 px-4 pb-3.5 pt-[max(1rem,env(safe-area-inset-top))]"
              style={{
                borderBottom: "1px solid var(--surface-hairline)",
              }}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <BrandMark className="h-9 w-9 shrink-0" />
                <div className="min-w-0">
                  <p
                    className="truncate text-sm font-bold leading-tight tracking-[-0.015em]"
                    style={{ color: "var(--text-primary)" }}
                  >
                    {profile.clinicName}
                  </p>
                  <p
                    className="mt-0.5 truncate text-[11px] font-medium leading-tight"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    {profile.doctorName}
                  </p>
                </div>
              </div>

              <button
                ref={closeButtonRef}
                type="button"
                onClick={onClose}
                aria-label="Close navigation menu"
                className="spatial-focus inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors hover:bg-[var(--surface-hover)]"
                style={{
                  backgroundColor: "var(--pill-track-bg)",
                  borderTop: "1px solid var(--pill-track-spec)",
                  color: "var(--text-primary)",
                }}
              >
                <X size={18} strokeWidth={2.1} aria-hidden="true" />
              </button>
            </div>

            {/* Scrollable primary navigation */}
            <nav
              aria-label="Primary pages"
              className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-3.5 py-4"
            >
              {/* Home link */}
              <div className="flex flex-col gap-1">
                <Link
                  href="/"
                  onClick={onClose}
                  aria-current={isHomeActive ? "page" : undefined}
                  className="spatial-focus flex min-h-11 items-center justify-between gap-2.5 rounded-2xl px-3 py-2.5 text-sm font-semibold transition-colors hover:bg-[var(--surface-hover)]"
                  style={
                    isHomeActive
                      ? {
                          backgroundColor: "var(--pill-active-bg)",
                          borderTop: "1px solid var(--pill-active-spec)",
                          color: "var(--accent-primary)",
                        }
                      : {
                          color: "var(--text-primary)",
                        }
                  }
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <Home
                      size={18}
                      strokeWidth={2}
                      className="shrink-0"
                      style={{
                        color: isHomeActive
                          ? "var(--accent-primary)"
                          : "var(--text-secondary)",
                      }}
                      aria-hidden="true"
                    />
                    <span className="truncate">Home Overview</span>
                  </span>
                  <ArrowUpRight
                    size={15}
                    strokeWidth={2}
                    className="shrink-0 opacity-65"
                    aria-hidden="true"
                  />
                </Link>
              </div>

              {/* Treatments SEO Group */}
              <div className="flex flex-col gap-1.5">
                <p
                  className="px-3 font-mono text-[10px] font-bold uppercase tracking-[0.14em]"
                  style={{ color: "var(--text-tertiary)" }}
                >
                  Treatments
                </p>
                <ul className="flex flex-col gap-1">
                  {TREATMENTS_SEO.map((item) => {
                    const Icon = TREATMENT_ICONS[item.treatmentId];
                    const href = `/treatments/${item.slug}`;
                    const isActive = pathname === href;

                    return (
                      <li key={item.slug}>
                        <Link
                          href={href}
                          onClick={onClose}
                          aria-current={isActive ? "page" : undefined}
                          className="spatial-focus flex min-h-11 items-center justify-between gap-2.5 rounded-2xl px-3 py-2.5 transition-colors hover:bg-[var(--surface-hover)]"
                          style={
                            isActive
                              ? {
                                  backgroundColor: "var(--pill-active-bg)",
                                  borderTop:
                                    "1px solid var(--pill-active-spec)",
                                  color: "var(--accent-primary)",
                                }
                              : {
                                  color: "var(--text-primary)",
                                }
                          }
                        >
                          <span className="flex min-w-0 items-center gap-3">
                            <span
                              className="grid h-8 w-8 shrink-0 place-items-center rounded-xl"
                              style={{
                                backgroundColor: isActive
                                  ? "var(--glass-3-bg)"
                                  : "var(--surface-inset-bg)",
                                color: isActive
                                  ? "var(--accent-primary)"
                                  : "var(--text-secondary)",
                              }}
                              aria-hidden="true"
                            >
                              <Icon size={16} strokeWidth={2} />
                            </span>
                            <span className="min-w-0">
                              <span className="block truncate text-[13px] font-semibold leading-snug">
                                {item.shortTitle}
                              </span>
                              <span
                                className="block truncate font-mono text-[10px] font-medium tabular-nums"
                                style={{ color: "var(--text-tertiary)" }}
                              >
                                {item.durationLabel}
                              </span>
                            </span>
                          </span>
                          <ArrowUpRight
                            size={14}
                            strokeWidth={2}
                            className="shrink-0 opacity-60"
                            aria-hidden="true"
                          />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>

              {/* Clinic & Patient Resources */}
              <div className="flex flex-col gap-1.5">
                <p
                  className="px-3 font-mono text-[10px] font-bold uppercase tracking-[0.14em]"
                  style={{ color: "var(--text-tertiary)" }}
                >
                  Clinic &amp; Patient Care
                </p>
                <div className="flex flex-col gap-1">
                  <Link
                    href="/about"
                    onClick={onClose}
                    aria-current={isAboutActive ? "page" : undefined}
                    className="spatial-focus flex min-h-11 items-center justify-between gap-2.5 rounded-2xl px-3 py-2.5 transition-colors hover:bg-[var(--surface-hover)]"
                    style={
                      isAboutActive
                        ? {
                            backgroundColor: "var(--pill-active-bg)",
                            borderTop: "1px solid var(--pill-active-spec)",
                            color: "var(--accent-primary)",
                          }
                        : {
                            color: "var(--text-primary)",
                          }
                    }
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <span
                        className="grid h-8 w-8 shrink-0 place-items-center rounded-xl"
                        style={{
                          backgroundColor: "var(--cat-imp-bg)",
                          color: "var(--cat-imp-text)",
                        }}
                        aria-hidden="true"
                      >
                        <Stethoscope size={16} strokeWidth={2} />
                      </span>
                      <span className="truncate text-[13px] font-semibold leading-snug">
                        About Doctor &amp; Sterilization
                      </span>
                    </span>
                    <ArrowUpRight
                      size={14}
                      strokeWidth={2}
                      className="shrink-0 opacity-60"
                      aria-hidden="true"
                    />
                  </Link>

                  <Link
                    href="/care"
                    onClick={onClose}
                    aria-current={isCareActive ? "page" : undefined}
                    className="spatial-focus flex min-h-11 items-center justify-between gap-2.5 rounded-2xl px-3 py-2.5 transition-colors hover:bg-[var(--surface-hover)]"
                    style={
                      isCareActive
                        ? {
                            backgroundColor: "var(--pill-active-bg)",
                            borderTop: "1px solid var(--pill-active-spec)",
                            color: "var(--accent-primary)",
                          }
                        : {
                            color: "var(--text-primary)",
                          }
                    }
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      <span
                        className="grid h-8 w-8 shrink-0 place-items-center rounded-xl"
                        style={{
                          backgroundColor: "var(--cat-rest-bg)",
                          color: "var(--cat-rest-text)",
                        }}
                        aria-hidden="true"
                      >
                        <HeartPulse size={16} strokeWidth={2} />
                      </span>
                      <span className="min-w-0">
                        <span className="block truncate text-[13px] font-semibold leading-snug">
                          Post-Op Care Guides
                        </span>
                        <span
                          className="block font-mono text-[10px] font-medium"
                          style={{ color: "var(--text-tertiary)" }}
                        >
                          EN / MR / HI
                        </span>
                      </span>
                    </span>
                    <ArrowUpRight
                      size={14}
                      strokeWidth={2}
                      className="shrink-0 opacity-60"
                      aria-hidden="true"
                    />
                  </Link>
                </div>
              </div>
            </nav>

            {/* Bottom Quick Action Strip */}
            <div
              className="flex shrink-0 flex-col gap-2 px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]"
              style={{
                borderTop: "1px solid var(--surface-hairline)",
                backgroundColor: "var(--surface-inset-bg)",
              }}
            >
              <div className="grid grid-cols-2 gap-2">
                <a
                  href={phoneHref}
                  onClick={onClose}
                  className="spatial-focus inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors hover:bg-[var(--surface-hover)]"
                  style={{
                    backgroundColor: "var(--pill-track-bg)",
                    borderTop: "1px solid var(--pill-track-spec)",
                    color: "var(--text-primary)",
                  }}
                >
                  <Phone
                    size={15}
                    strokeWidth={2.1}
                    style={{ color: "var(--accent-emerald)" }}
                    aria-hidden="true"
                  />
                  <span className="whitespace-nowrap">Call Clinic</span>
                </a>

                <button
                  type="button"
                  onClick={handleSaveContact}
                  className="spatial-focus inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors hover:bg-[var(--surface-hover)]"
                  style={{
                    backgroundColor: "var(--pill-track-bg)",
                    borderTop: "1px solid var(--pill-track-spec)",
                    color: justSaved
                      ? "var(--accent-emerald)"
                      : "var(--text-primary)",
                  }}
                >
                  {justSaved ? (
                    <Check size={15} strokeWidth={2.4} aria-hidden="true" />
                  ) : (
                    <Contact
                      size={15}
                      strokeWidth={2.1}
                      style={{ color: "var(--accent-primary)" }}
                      aria-hidden="true"
                    />
                  )}
                  <span className="whitespace-nowrap">
                    {justSaved ? "Saved" : "Save Contact"}
                  </span>
                </button>
              </div>

              <Link
                href="/#book"
                onClick={onClose}
                className="cta-primary spatial-focus inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full px-4 text-xs font-semibold sm:text-[13px]"
              >
                <CalendarCheck2 size={16} strokeWidth={2.1} aria-hidden="true" />
                <span>Book Appointment</span>
              </Link>
            </div>
          </motion.aside>
        </div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}
