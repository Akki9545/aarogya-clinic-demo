"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  ArrowUpRight,
  BadgeCheck,
  CalendarCheck2,
  Check,
  ChevronRight,
  Clock,
  Crosshair,
  Languages,
  MapPin,
  MessageCircle,
  ScanLine,
  ShieldCheck,
  Smile,
  Sparkles,
  Star,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useMemo, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { useClinicStore } from "@/components/ClinicStoreProvider";
import {
  MiniSparkline,
  OdometerNumber,
  TactileGauge,
} from "@/components/MotionPrimitives";
import { useTheme } from "@/components/ThemeProvider";
import { SaveClinicContactButton } from "@/components/SaveClinicContactButton";
import { TreatmentArtwork } from "@/components/TreatmentArtwork";
import { STUDIO_LOCATION } from "@/lib/booking";
import {
  deriveDoctorInitials,
  getQueueTone,
} from "@/lib/clinicStore";
import {
  HERO_TREATMENTS,
  RECOVERY_AXIS_LABELS,
  RECOVERY_TREND,
  type TreatmentId,
} from "@/lib/treatments";
import { getTreatmentSlugById } from "@/lib/treatmentsSeo";
import { EASE, INSTANT, SPRING } from "@/lib/motion";

const TREATMENT_ICONS: Record<TreatmentId, LucideIcon> = {
  implants: Crosshair,
  rct: ShieldCheck,
  aligners: Smile,
  cbct: ScanLine,
};

interface TreatmentTheme {
  textLight: string;
  textDark: string;
  tintLight: string;
  tintDark: string;
  solidBg: string;
  shadow: string;
}

/** Per-treatment accent identity: Implants=Indigo, RCT=Emerald, Aligners=Cyan, CBCT=Violet. */
const TREATMENT_THEMES: Record<TreatmentId, TreatmentTheme> = {
  implants: {
    textLight: "#4338CA",
    textDark: "#A5B4FC",
    tintLight: "rgba(79, 70, 229, 0.08)",
    tintDark: "rgba(99, 102, 241, 0.14)",
    solidBg: "linear-gradient(135deg, #4F46E5 0%, #2563EB 100%)",
    shadow: "0 10px 26px -10px rgba(79, 70, 229, 0.42)",
  },
  rct: {
    textLight: "#047857",
    textDark: "#6EE7B7",
    tintLight: "rgba(16, 185, 129, 0.09)",
    tintDark: "rgba(16, 185, 129, 0.14)",
    solidBg: "linear-gradient(135deg, #10B981 0%, #059669 100%)",
    shadow: "0 10px 26px -10px rgba(16, 185, 129, 0.42)",
  },
  aligners: {
    textLight: "#0369A1",
    textDark: "#7DD3FC",
    tintLight: "rgba(14, 165, 233, 0.09)",
    tintDark: "rgba(14, 165, 233, 0.15)",
    solidBg: "linear-gradient(135deg, #0EA5E9 0%, #0D9488 100%)",
    shadow: "0 10px 26px -10px rgba(14, 165, 233, 0.42)",
  },
  cbct: {
    textLight: "#6D28D9",
    textDark: "#C4B5FD",
    tintLight: "rgba(124, 58, 237, 0.08)",
    tintDark: "rgba(139, 92, 246, 0.15)",
    solidBg: "linear-gradient(135deg, #7C3AED 0%, #4F46E5 100%)",
    shadow: "0 10px 26px -10px rgba(124, 58, 237, 0.42)",
  },
};

const CYAN_HEX = "#0EA5E9";
const EMERALD_HEX = "#10B981";
const EMERALD_TEXT_LIGHT = "#059669";

/** Props for the flagship SpatialHero cockpit section. */
export interface SpatialHeroProps {
  /** Optional starting treatment preset. Defaults to "implants". */
  initialTreatmentId?: TreatmentId;
}

/**
 * Flagship 12-column spatial medical hero cockpit.
 * Features colorful glossy Treatment Overview illustrations, per-treatment
 * tinted selector cards, amber-star trust pill, emerald WhatsApp CTA,
 * indigo Treated Smiles odometer, and emerald-cyan gauge and sparkline.
 */
export function SpatialHero({
  initialTreatmentId = "implants",
}: SpatialHeroProps) {
  const { isLight } = useTheme();
  const { profile, liveQueue, slots, compliance } = useClinicStore();
  const showTrustMetrics = compliance.showTrustMetrics;
  const reduced = useReducedMotion() === true;

  const [selectedId, setSelectedId] = useState<TreatmentId>(initialTreatmentId);
  const [selectedSlotId, setSelectedSlotId] = useState<string>("e-1730");

  const doctorInitials = useMemo(
    () => deriveDoctorInitials(profile.doctorName),
    [profile.doctorName],
  );
  const queueTone = getQueueTone(liveQueue.statusLabel);
  const shortStatusLabel =
    queueTone === "closed"
      ? "Closed"
      : queueTone === "busy"
        ? liveQueue.statusLabel.split("—")[0].trim()
        : "Open";
  const statusBadgeColor =
    queueTone === "closed"
      ? isLight
        ? "#E11D48"
        : "#FB7185"
      : queueTone === "busy"
        ? isLight
          ? "#D97706"
          : "#FBBF24"
        : isLight
          ? EMERALD_TEXT_LIGHT
          : EMERALD_HEX;
  const statusBadgeBg =
    queueTone === "closed"
      ? "rgba(244, 63, 94, 0.14)"
      : queueTone === "busy"
        ? "rgba(245, 158, 11, 0.15)"
        : "var(--queue-pill-bg)";
  const statusDotColor =
    queueTone === "closed"
      ? "#F43F5E"
      : queueTone === "busy"
        ? "#F59E0B"
        : EMERALD_HEX;
  const displaySlots = useMemo(() => slots.slice(0, 3), [slots]);

  const activeTreatment =
    HERO_TREATMENTS.find((item) => item.id === selectedId) ?? HERO_TREATMENTS[0];
  const activeTheme = TREATMENT_THEMES[activeTreatment.id];

  const emeraldTextHex = isLight ? EMERALD_TEXT_LIGHT : EMERALD_HEX;
  const indigoGradient = isLight
    ? "linear-gradient(135deg, #2563EB 0%, #4F46E5 100%)"
    : "linear-gradient(135deg, #60A5FA 0%, #818CF8 100%)";

  const cardTransition = reduced ? INSTANT : SPRING.entrance;
  const swapTransition = reduced ? INSTANT : { duration: 0.24, ease: EASE };
  const exitTransition = reduced ? INSTANT : { duration: 0.18, ease: EASE };

  const scrollToSection = useCallback(
    (id: "book" | "rates") => {
      const target = document.getElementById(id);
      if (!target) return;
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

  const handleTabKeyDown = useCallback(
    (event: ReactKeyboardEvent<HTMLButtonElement>, index: number) => {
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
      event.preventDefault();
      const offset = event.key === "ArrowRight" ? 1 : -1;
      const nextIndex =
        (index + offset + HERO_TREATMENTS.length) % HERO_TREATMENTS.length;
      setSelectedId(HERO_TREATMENTS[nextIndex].id);
    },
    [],
  );

  const handleSelectSlot = useCallback(
    (slotId: string) => {
      setSelectedSlotId(slotId);
      scrollToSection("book");
    },
    [scrollToSection],
  );

  return (
    <section
      id="overview"
      aria-labelledby="hero-heading"
      className="scroll-mt-32 xl:scroll-mt-24"
    >
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start xl:gap-6">
        {/* Left / Center Main Stage (8 columns on lg+) */}
        <motion.div
          initial={reduced ? false : { opacity: 1, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={cardTransition}
          className="glass-1 relative flex flex-col gap-5 overflow-hidden rounded-[22px] p-4 sm:gap-6 sm:p-6 lg:col-span-8 xl:p-7"
        >
          {/* Subtle ambient corner glow behind hero glass */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full blur-3xl"
            style={{
              background: isLight
                ? "rgba(14, 165, 233, 0.16)"
                : "rgba(14, 165, 233, 0.18)",
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-16 -left-16 h-48 w-48 rounded-full blur-3xl"
            style={{
              background: isLight
                ? "rgba(16, 185, 129, 0.13)"
                : "rgba(79, 70, 229, 0.16)",
            }}
          />

          {/* Trust eyebrow + headline + concise subcopy */}
          <div className="relative z-10 flex flex-col gap-3">
            <div
              className="inline-flex w-fit max-w-full flex-wrap items-center gap-x-2 gap-y-1 rounded-full px-3.5 py-1.5"
              style={{
                background: isLight
                  ? "linear-gradient(135deg, rgba(254,243,199,0.72) 0%, rgba(224,242,254,0.78) 100%)"
                  : "linear-gradient(135deg, rgba(245,158,11,0.16) 0%, rgba(14,165,233,0.14) 100%)",
                boxShadow: "inset 0 1px 0 rgba(255,255,255,0.45)",
              }}
            >
              <ShieldCheck
                size={14}
                strokeWidth={2.2}
                className="shrink-0"
                style={{ color: "var(--accent-primary)" }}
                aria-hidden="true"
              />
              <Star
                size={13}
                strokeWidth={2}
                className="shrink-0"
                fill="#F59E0B"
                style={{ color: "#F59E0B" }}
                aria-hidden="true"
              />
              <span
                className="font-mono text-[10px] font-semibold uppercase tracking-[0.09em] sm:text-[11px]"
                style={{ color: "var(--text-primary)" }}
              >
                {profile.locationShort} &bull;{" "}
                <span style={{ color: "var(--accent-amber)" }}>4.9</span>{" "}
                Google Rating (240+ Reviews)
              </span>
            </div>

            <h1
              id="hero-heading"
              className="text-[26px] font-bold leading-[1.12] tracking-[-0.025em] sm:text-[36px] xl:text-[42px]"
              style={{ color: "var(--text-primary)" }}
            >
              Precision,{" "}
              <span className="text-gradient-brand">Pain-Free</span>{" "}
              Dental Care &amp; Implants.
            </h1>

            <p
              className="max-w-[60ch] text-sm leading-relaxed sm:text-[15px]"
              style={{ color: "var(--text-secondary)" }}
            >
              Guided titanium implants, single-sitting rotary root canals, and
              low-radiation 3D CBCT imaging — delivered calmly with transparent
              3-language pricing.
            </p>
          </div>

          {/* Borderless Tonal Centerpiece Studio Stage ("Treatment Overview") */}
          <div className="spatial-stage relative z-10 overflow-hidden rounded-[20px] p-3.5 sm:p-5">
            {/* Soft per-treatment ambient tint inside stage */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 transition-opacity duration-300"
              style={{
                background: `radial-gradient(60% 60% at 50% 48%, ${
                  isLight ? activeTheme.tintLight : activeTheme.tintDark
                } 0%, transparent 74%)`,
              }}
            />

            {/* Stage top bar */}
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className="inline-block h-2.5 w-2.5 rounded-full"
                  style={{
                    backgroundColor: "#10B981",
                    boxShadow: "0 0 10px rgba(16, 185, 129, 0.7)",
                  }}
                  aria-hidden="true"
                />
                <span
                  className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] sm:text-[11px]"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Treatment Overview
                </span>
                <span
                  className="rounded-full px-2 py-0.5 font-mono text-[10px] font-bold tabular-nums"
                  style={{
                    color: isLight
                      ? activeTheme.textLight
                      : activeTheme.textDark,
                    backgroundColor: isLight
                      ? activeTheme.tintLight
                      : activeTheme.tintDark,
                  }}
                >
                  {activeTreatment.code}
                </span>
              </div>

              <span
                className="inline-flex items-center gap-1 rounded-full px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.06em] text-white"
                style={{
                  background: activeTheme.solidBg,
                  boxShadow: activeTheme.shadow,
                }}
              >
                <Sparkles size={11} strokeWidth={2.2} aria-hidden="true" />
                {activeTreatment.badge}
              </span>
            </div>

            {/* Colorful glossy SVG illustration stage */}
            <div
              id={`treatment-panel-${activeTreatment.id}`}
              role="tabpanel"
              aria-labelledby={`treatment-tab-${activeTreatment.id}`}
              className="relative my-3 flex min-h-[188px] items-center justify-center sm:my-4 sm:min-h-[280px] sm:pb-14 sm:pt-12"
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={activeTreatment.id}
                  initial={reduced ? false : { opacity: 0, scale: 0.95, y: 8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={
                    reduced
                      ? undefined
                      : { opacity: 0, scale: 0.95, y: -6, transition: exitTransition }
                  }
                  transition={swapTransition}
                  className="flex w-full items-center justify-center"
                >
                  <TreatmentArtwork
                    treatmentId={activeTreatment.id}
                    label={activeTreatment.diagramLabel}
                    accent={CYAN_HEX}
                    emerald={EMERALD_HEX}
                    isLight={isLight}
                  />
                </motion.div>
              </AnimatePresence>

              {/* Floating frosted telemetry pills on sm+ */}
              <div className="pointer-events-none hidden sm:block">
                <motion.div
                  key={`time-${activeTreatment.id}`}
                  initial={reduced ? false : { opacity: 1, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={swapTransition}
                  className="glass-2 absolute left-0 top-1 inline-flex items-center gap-2 rounded-full px-3 py-1.5"
                >
                  <span
                    className="grid h-5 w-5 place-items-center rounded-full"
                    style={{ backgroundColor: "rgba(14,165,233,0.16)", color: "#0EA5E9" }}
                  >
                    <Clock size={12} strokeWidth={2.3} aria-hidden="true" />
                  </span>
                  <span
                    className="text-[11px] font-medium"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Procedure Time
                  </span>
                  <span
                    className="font-mono text-xs font-bold tabular-nums"
                    style={{ color: "var(--text-primary)" }}
                  >
                    {activeTreatment.procedureTime}
                  </span>
                </motion.div>

                <motion.div
                  key={`comfort-${activeTreatment.id}`}
                  initial={reduced ? false : { opacity: 1, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={swapTransition}
                  className="glass-2 absolute bottom-0 left-0 inline-flex items-center gap-2 rounded-full px-3 py-1.5"
                >
                  <span
                    className="grid h-5 w-5 place-items-center rounded-full"
                    style={{ backgroundColor: "rgba(79,70,229,0.14)", color: "#4F46E5" }}
                  >
                    <ShieldCheck size={12} strokeWidth={2.3} aria-hidden="true" />
                  </span>
                  <span
                    className="text-[11px] font-medium"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Comfort
                  </span>
                  <span
                    className="font-mono text-[11px] font-bold"
                    style={{ color: "var(--text-primary)" }}
                  >
                    {activeTreatment.comfortProtocol}
                  </span>
                </motion.div>

                <motion.div
                  key={`success-${activeTreatment.id}`}
                  initial={reduced ? false : { opacity: 1, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={swapTransition}
                  className="glass-2 absolute bottom-0 right-0 inline-flex items-center gap-2 rounded-full px-3 py-1.5"
                >
                  <span
                    className="grid h-5 w-5 place-items-center rounded-full"
                    style={{ backgroundColor: "rgba(16,185,129,0.16)", color: "#10B981" }}
                  >
                    <Activity size={12} strokeWidth={2.3} aria-hidden="true" />
                  </span>
                  <span
                    className="text-[11px] font-medium"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Success Rate
                  </span>
                  <span
                    className="font-mono text-xs font-bold tabular-nums"
                    style={{ color: emeraldTextHex }}
                  >
                    {activeTreatment.successRate}
                  </span>
                </motion.div>
              </div>
            </div>

            {/* Compact telemetry pills below SVG on 360px mobile (< sm) */}
            <div className="relative z-10 grid grid-cols-2 gap-2 sm:hidden">
              <div className="glass-2 flex items-center gap-2 rounded-[14px] px-2.5 py-2">
                <Clock
                  size={14}
                  strokeWidth={2.1}
                  className="shrink-0"
                  style={{ color: "var(--accent-primary)" }}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p
                    className="truncate text-[10px] font-medium"
                    style={{ color: "var(--text-tertiary)" }}
                  >
                    Procedure Time
                  </p>
                  <p
                    className="truncate font-mono text-xs font-bold tabular-nums"
                    style={{ color: "var(--text-primary)" }}
                  >
                    {activeTreatment.procedureTime}
                  </p>
                </div>
              </div>

              <div className="glass-2 flex items-center gap-2 rounded-[14px] px-2.5 py-2">
                <Activity
                  size={14}
                  strokeWidth={2.1}
                  className="shrink-0"
                  style={{ color: emeraldTextHex }}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p
                    className="truncate text-[10px] font-medium"
                    style={{ color: "var(--text-tertiary)" }}
                  >
                    Success Rate
                  </p>
                  <p
                    className="truncate font-mono text-xs font-bold tabular-nums"
                    style={{ color: emeraldTextHex }}
                  >
                    {activeTreatment.successRate}
                  </p>
                </div>
              </div>

              <div className="glass-2 col-span-2 flex items-center gap-2 rounded-[14px] px-2.5 py-2">
                <ShieldCheck
                  size={14}
                  strokeWidth={2.1}
                  className="shrink-0"
                  style={{ color: "var(--accent-indigo)" }}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p
                    className="text-[10px] font-medium"
                    style={{ color: "var(--text-tertiary)" }}
                  >
                    Comfort Protocol
                  </p>
                  <p
                    className="truncate font-mono text-xs font-bold"
                    style={{ color: "var(--text-primary)" }}
                  >
                    {activeTreatment.comfortProtocol}
                  </p>
                </div>
              </div>
            </div>

            {/* Stage footer descriptor */}
            <p
              className="relative z-10 mt-3 text-center font-mono text-[10px] font-medium tracking-[0.06em] sm:mt-2 sm:text-[11px]"
              style={{ color: "var(--text-tertiary)" }}
            >
              {activeTreatment.stageCaption}
            </p>
          </div>

          {/* 4-Card Color-Tinted Interactive Selector Dock */}
          <div
            role="tablist"
            aria-label="Select dental treatment overview"
            className="relative z-10 grid grid-cols-2 gap-2.5 sm:gap-3 xl:grid-cols-4"
          >
            {HERO_TREATMENTS.map((treatment, index) => {
              const Icon = TREATMENT_ICONS[treatment.id];
              const isSelected = treatment.id === selectedId;
              const tTheme = TREATMENT_THEMES[treatment.id];
              const textColor = isLight ? tTheme.textLight : tTheme.textDark;
              const tintBg = isLight ? tTheme.tintLight : tTheme.tintDark;

              const detailHref = `/treatments/${getTreatmentSlugById(treatment.id)}`;

              return (
                <div
                  key={treatment.id}
                  role="none"
                  className="relative flex min-w-0 flex-col rounded-[16px] transition-transform hover:-translate-y-0.5"
                  style={{
                    backgroundColor: tintBg,
                    boxShadow: "inset 0 1px 0 rgba(255,255,255,0.45)",
                  }}
                >
                  {isSelected ? (
                    <motion.span
                      layoutId="treatment-selector-active"
                      transition={reduced ? INSTANT : SPRING.entrance}
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 rounded-[16px]"
                      style={{
                        backgroundColor: isLight
                          ? "rgba(255, 255, 255, 0.88)"
                          : "rgba(15, 23, 42, 0.72)",
                        boxShadow: `${tTheme.shadow}, inset 0 1px 0 rgba(255,255,255,0.75)`,
                      }}
                    />
                  ) : null}

                  <motion.button
                    id={`treatment-tab-${treatment.id}`}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    aria-controls={`treatment-panel-${treatment.id}`}
                    tabIndex={isSelected ? 0 : -1}
                    onClick={() => setSelectedId(treatment.id)}
                    onKeyDown={(event) => handleTabKeyDown(event, index)}
                    whileTap={reduced ? undefined : { scale: 0.98 }}
                    transition={SPRING.pop}
                    className="spatial-focus relative z-10 flex min-h-[104px] min-w-0 flex-1 cursor-pointer flex-col justify-between rounded-t-[16px] p-3 pb-2 text-left"
                  >
                    <div className="flex w-full items-start justify-between gap-1.5">
                      <span
                        className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl transition-colors"
                        style={
                          isSelected
                            ? {
                                background: tTheme.solidBg,
                                color: "#FFFFFF",
                                boxShadow: tTheme.shadow,
                              }
                            : {
                                backgroundColor: isLight
                                  ? "rgba(255,255,255,0.8)"
                                  : "rgba(255,255,255,0.08)",
                                color: textColor,
                              }
                        }
                      >
                        <Icon size={16} strokeWidth={2.1} aria-hidden="true" />
                      </span>
                      <span
                        className="truncate font-mono text-[10px] font-bold tabular-nums"
                        style={{ color: textColor }}
                      >
                        {treatment.procedureTime}
                      </span>
                    </div>

                    <div className="mt-2.5 min-w-0">
                      <p
                        className="text-[12.5px] font-bold leading-snug sm:text-[13px]"
                        style={{ color: "var(--text-primary)" }}
                      >
                        {treatment.title}
                      </p>
                      <p
                        className="mt-0.5 text-[11px] leading-snug"
                        style={{ color: "var(--text-secondary)" }}
                      >
                        {treatment.subtitle}
                      </p>
                      <p
                        className="mt-1.5 font-mono text-[10px] font-bold"
                        style={{
                          color:
                            treatment.id === "implants" && isSelected
                              ? "var(--accent-amber)"
                              : textColor,
                        }}
                      >
                        {treatment.badge}
                      </p>
                    </div>
                  </motion.button>

                  <Link
                    href={detailHref}
                    className="spatial-focus relative z-10 flex min-h-11 items-center justify-between gap-1 rounded-b-[16px] px-3 py-1.5 text-[10.5px] font-semibold leading-tight transition-colors hover:bg-[var(--surface-hover)] sm:text-[11px]"
                    style={{
                      borderTop: "1px solid var(--surface-hairline)",
                      color: textColor,
                    }}
                  >
                    <span className="min-w-0">Full Procedure &amp; FAQs</span>
                    <ArrowUpRight
                      size={13}
                      strokeWidth={2.2}
                      className="shrink-0"
                      aria-hidden="true"
                    />
                  </Link>
                </div>
              );
            })}
          </div>

          {/* Primary WhatsApp Emerald & Secondary CTAs */}
          <div className="relative z-10 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
            <motion.button
              type="button"
              onClick={() => scrollToSection("book")}
              whileTap={reduced ? undefined : { scale: 0.97 }}
              transition={SPRING.pop}
              className="cta-whatsapp spatial-focus inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-semibold sm:w-auto"
            >
              <MessageCircle size={18} strokeWidth={2.1} aria-hidden="true" />
              <span>Book Slot on WhatsApp</span>
            </motion.button>

            <motion.button
              type="button"
              onClick={() => scrollToSection("rates")}
              whileTap={reduced ? undefined : { scale: 0.97 }}
              transition={SPRING.pop}
              className="glass-2 spatial-focus inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full px-5 py-3 text-center text-[13px] font-semibold leading-snug transition-colors sm:w-auto sm:text-sm"
              style={{ color: "var(--text-primary)" }}
            >
              <Languages
                size={16}
                strokeWidth={2.1}
                className="shrink-0"
                style={{ color: "var(--accent-primary)" }}
                aria-hidden="true"
              />
              <span>View 3-Language Rate List (EN / मराठी / हिंदी)</span>
            </motion.button>
          </div>
        </motion.div>

        {/* Right Spatial Telemetry & Schedule Column (4 columns on lg+) */}
        <motion.div
          initial={reduced ? false : { opacity: 1, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={reduced ? INSTANT : { ...SPRING.entrance, delay: 0.08 }}
          className="flex flex-col gap-4 sm:gap-5 lg:col-span-4"
        >
          {/* Doctor Credentials Glass Card (Cobalt Indigo Reg. Badge) */}
          <article className="glass-1 rounded-[22px] p-4 sm:p-5">
            <div className="flex items-start gap-3">
              <div className="relative shrink-0">
                <div
                  className="flex h-12 w-12 items-center justify-center rounded-2xl font-mono text-sm font-bold tracking-wide text-white"
                  style={{
                    background: "var(--grad-indigo)",
                    boxShadow: "0 10px 22px -8px rgba(79, 70, 229, 0.52)",
                  }}
                  aria-hidden="true"
                >
                  {doctorInitials}
                </div>
                <span
                  className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full"
                  style={{
                    background: "var(--grad-emerald)",
                    color: "#FFFFFF",
                    boxShadow: "0 0 0 2px var(--canvas-page)",
                  }}
                  title="Verified Practitioner"
                >
                  <BadgeCheck size={12} strokeWidth={2.5} aria-hidden="true" />
                </span>
              </div>

              <div className="min-w-0 flex-1">
                <p
                  className="font-mono text-[10px] font-bold uppercase tracking-[0.14em]"
                  style={{ color: "var(--accent-indigo)" }}
                >
                  Lead Clinician
                </p>
                <h2
                  className="mt-0.5 text-[16px] font-bold leading-snug tracking-[-0.015em]"
                  style={{ color: "var(--text-primary)" }}
                >
                  {profile.doctorName}
                </h2>
                <p
                  className="mt-0.5 text-xs leading-snug"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {profile.doctorQualification}
                </p>
                <span
                  className="mt-2 inline-flex rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold leading-snug tabular-nums"
                  style={{
                    backgroundColor: "var(--cat-imp-bg)",
                    color: "var(--cat-imp-text)",
                  }}
                >
                  Reg. No. {profile.registrationNumber} &bull;{" "}
                  {profile.doctorExperience}
                </span>
              </div>
            </div>

            <div
              className="mt-3.5 flex items-start gap-2 rounded-2xl px-3 py-2.5"
              style={{ backgroundColor: "var(--surface-inset-bg)" }}
            >
              <Clock
                size={14}
                strokeWidth={2.1}
                className="mt-0.5 shrink-0"
                style={{ color: emeraldTextHex }}
                aria-hidden="true"
              />
              <p
                className="text-xs leading-relaxed"
                style={{ color: "var(--text-secondary)" }}
              >
                {profile.timings}
              </p>
            </div>

            {/* Doctor Credibility Card Action Row: 1-tap vCard save + map link */}
            <div className="mt-3 flex items-center gap-2">
              <SaveClinicContactButton className="w-full sm:flex-1" />
              <motion.a
                href={
                  profile.googleMapsUrl || STUDIO_LOCATION.mapsHref
                }
                target="_blank"
                rel="noopener noreferrer"
                whileTap={reduced ? undefined : { scale: 0.97 }}
                transition={SPRING.pop}
                className="spatial-focus inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-[13px] font-semibold"
                style={{
                  backgroundColor: "var(--surface-inset-bg)",
                  borderTop: "1px solid var(--surface-hairline)",
                  boxShadow: "var(--surface-inset-shadow)",
                  color: "var(--accent-primary)",
                }}
                aria-label="Open Google Maps directions"
              >
                <MapPin size={15} strokeWidth={2.1} aria-hidden="true" />
                <span>Map</span>
              </motion.a>
            </div>
          </article>

          {/* Live Clinic Metrics Bento: 2-card compact grid + wide card.
              DCI visibility control: hidden when trust metrics are off. */}
          {showTrustMetrics ? (
          <div className="grid grid-cols-2 gap-3 sm:gap-4">
            {/* Treated Smiles Card — Cobalt Indigo accent */}
            <article
              className="glass-1 relative flex min-w-0 flex-col justify-between overflow-hidden rounded-[22px] p-3.5 sm:p-4"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full blur-2xl"
                style={{ background: "rgba(79, 70, 229, 0.16)" }}
              />
              <div className="relative z-10 flex items-center justify-between gap-1.5">
                <span
                  className="text-[11px] font-semibold leading-tight"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Treated Smiles
                </span>
                <span
                  className="grid h-6 w-6 shrink-0 place-items-center rounded-lg"
                  style={{
                    backgroundColor: "var(--cat-imp-bg)",
                    color: "var(--cat-imp-text)",
                  }}
                >
                  <Smile size={13} strokeWidth={2.2} aria-hidden="true" />
                </span>
              </div>

              <div
                className="relative z-10 my-2 flex items-center justify-center"
                aria-label="4,820 plus treated smiles"
              >
                <OdometerNumber
                  value={4820}
                  thousandsSeparator
                  suffix="+"
                  size={30}
                  accent={isLight ? "#2563EB" : "#818CF8"}
                  gradient={indigoGradient}
                />
              </div>

              <p
                className="relative z-10 text-center font-mono text-[10px] font-semibold uppercase tracking-[0.1em]"
                style={{ color: "var(--accent-indigo)" }}
              >
                Verified Cases
              </p>
            </article>

            {/* Pain-Free Comfort Card — Emerald-Cyan gradient arc */}
            <article className="glass-1 relative flex min-w-0 flex-col items-center justify-between overflow-hidden rounded-[22px] p-3 sm:p-4">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -left-8 -top-8 h-24 w-24 rounded-full blur-2xl"
                style={{ background: "rgba(16, 185, 129, 0.18)" }}
              />
              <div className="relative z-10 flex w-full items-center justify-between gap-1">
                <span
                  className="text-[11px] font-semibold leading-tight"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Pain-Free
                </span>
                <span
                  className="grid h-6 w-6 shrink-0 place-items-center rounded-lg"
                  style={{
                    backgroundColor: "var(--cat-rest-bg)",
                    color: "var(--cat-rest-text)",
                  }}
                >
                  <ShieldCheck size={13} strokeWidth={2.2} aria-hidden="true" />
                </span>
              </div>

              <div className="relative z-10 my-1.5 flex items-center justify-center">
                <TactileGauge
                  value={99}
                  size={104}
                  accent={EMERALD_HEX}
                  secondaryAccent={CYAN_HEX}
                />
              </div>

              <p
                className="relative z-10 text-center font-mono text-[10px] font-semibold uppercase tracking-[0.1em]"
                style={{ color: emeraldTextHex }}
              >
                Comfort (%)
              </p>
            </article>

            {/* Patient Recovery Satisfaction Wide Card — Emerald rising area */}
            <article className="glass-1 relative col-span-2 overflow-hidden rounded-[22px] p-4">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-10 right-0 h-28 w-40 rounded-full blur-3xl"
                style={{ background: "rgba(16, 185, 129, 0.14)" }}
              />
              <div className="relative z-10 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p
                    className="text-xs font-semibold leading-snug"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Patient Recovery Satisfaction
                  </p>
                  <div
                    className="mt-1.5 inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10px] font-bold"
                    style={{
                      backgroundColor: "var(--cat-rest-bg)",
                      color: emeraldTextHex,
                    }}
                  >
                    <TrendingUp size={11} strokeWidth={2.4} aria-hidden="true" />
                    <span>+5.2% steady trend</span>
                  </div>
                </div>

                <span
                  className="shrink-0 font-mono text-2xl font-bold leading-none tracking-[-0.02em] tabular-nums"
                  style={{ color: emeraldTextHex }}
                >
                  98.6%
                </span>
              </div>

              <div className="relative z-10 mt-3 w-full px-1 [&_svg]:h-auto [&_svg]:w-full">
                <MiniSparkline
                  data={RECOVERY_TREND}
                  width={280}
                  height={58}
                  accent={EMERALD_HEX}
                  secondaryAccent={CYAN_HEX}
                  fill
                />
              </div>

              <div className="relative z-10 mt-1.5 flex items-center justify-between px-1 font-mono text-[10px] tabular-nums">
                {RECOVERY_AXIS_LABELS.map((tick) => (
                  <span key={tick} style={{ color: "var(--text-tertiary)" }}>
                    {tick}
                  </span>
                ))}
              </div>
            </article>
          </div>
          ) : null}

          {/* Today's Schedule Glass Card */}
          <article className="glass-1 rounded-[22px] p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className="grid h-7 w-7 place-items-center rounded-xl"
                  style={{
                    backgroundColor: "var(--cat-diag-bg)",
                    color: "var(--cat-diag-text)",
                  }}
                >
                  <CalendarCheck2 size={15} strokeWidth={2.1} aria-hidden="true" />
                </span>
                <h2
                  className="text-sm font-bold tracking-[-0.01em]"
                  style={{ color: "var(--text-primary)" }}
                >
                  Today&apos;s Schedule
                </h2>
              </div>

              <span
                className="inline-flex max-w-[160px] items-center gap-1.5 truncate rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.06em]"
                style={{
                  backgroundColor: statusBadgeBg,
                  color: statusBadgeColor,
                }}
                title={liveQueue.statusLabel}
              >
                <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
                  {reduced || queueTone === "closed" ? null : (
                    <motion.span
                      className="absolute inset-0 rounded-full"
                      style={{ backgroundColor: statusDotColor }}
                      animate={{ scale: [1, 2.2], opacity: [0.65, 0] }}
                      transition={{
                        duration: 1.9,
                        repeat: Infinity,
                        ease: "easeOut",
                      }}
                    />
                  )}
                  <span
                    className="relative h-2 w-2 rounded-full"
                    style={{ backgroundColor: statusDotColor }}
                  />
                </span>
                <span className="truncate">{shortStatusLabel}</span>
              </span>
            </div>

            <p
              className="mt-1.5 text-xs"
              style={{ color: "var(--text-secondary)" }}
            >
              Tap a live window to jump to booking.
            </p>

            <div className="mt-3 flex flex-col gap-2">
              {displaySlots.map((slot) => {
                const isFull = slot.availability === "Full";
                const isLimited =
                  slot.availability === "1 left" ||
                  slot.availability === "2 left";
                const isSelected = slot.id === selectedSlotId && !isFull;
                const slotDot = isFull
                  ? "#F43F5E"
                  : isLimited
                    ? "#F59E0B"
                    : EMERALD_HEX;
                const slotAccent = isFull
                  ? isLight
                    ? "#E11D48"
                    : "#FB7185"
                  : isLimited
                    ? isLight
                      ? "#D97706"
                      : "#FBBF24"
                    : emeraldTextHex;

                return (
                  <motion.button
                    key={slot.id}
                    type="button"
                    aria-pressed={isSelected}
                    disabled={isFull}
                    onClick={() => handleSelectSlot(slot.id)}
                    whileTap={reduced || isFull ? undefined : { scale: 0.98 }}
                    transition={SPRING.pop}
                    className={`spatial-focus relative flex min-h-11 w-full items-center justify-between gap-2 rounded-[14px] px-3.5 py-2.5 text-left transition-colors ${
                      isFull
                        ? "cursor-not-allowed opacity-65"
                        : "cursor-pointer"
                    }`}
                    style={{
                      backgroundColor: "var(--surface-inset-bg)",
                    }}
                  >
                    {isSelected ? (
                      <motion.span
                        layoutId="schedule-slot-active"
                        transition={reduced ? INSTANT : SPRING.entrance}
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 rounded-[14px]"
                        style={{
                          background: isLight
                            ? "linear-gradient(135deg, rgba(16,185,129,0.12) 0%, rgba(14,165,233,0.12) 100%)"
                            : "linear-gradient(135deg, rgba(16,185,129,0.18) 0%, rgba(14,165,233,0.16) 100%)",
                          boxShadow: "0 8px 20px -10px rgba(16, 185, 129, 0.35), inset 0 1px 0 rgba(255,255,255,0.4)",
                        }}
                      />
                    ) : null}

                    <span className="relative z-10 flex min-w-0 items-center gap-2.5">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{
                          backgroundColor: slotDot,
                          boxShadow: isSelected
                            ? `0 0 10px ${slotDot}b8`
                            : "none",
                        }}
                        aria-hidden="true"
                      />
                      <span className="min-w-0">
                        <span
                          className="block truncate font-mono text-xs font-bold tabular-nums"
                          style={{ color: "var(--text-primary)" }}
                        >
                          Today {slot.label}
                        </span>
                        <span
                          className="block text-[10px]"
                          style={{ color: "var(--text-tertiary)" }}
                        >
                          {slot.period} OPD &bull; {slot.availability}
                        </span>
                      </span>
                    </span>

                    <span
                      className="relative z-10 inline-flex shrink-0 items-center gap-1 font-mono text-[10px] font-bold uppercase tracking-[0.06em]"
                      style={{
                        color: isFull
                          ? slotAccent
                          : isSelected
                            ? emeraldTextHex
                            : "var(--accent-primary)",
                      }}
                    >
                      {isFull ? (
                        <span>Full</span>
                      ) : isSelected ? (
                        <>
                          <Check size={12} strokeWidth={2.6} aria-hidden="true" />
                          <span>Selected</span>
                        </>
                      ) : (
                        <>
                          <span>Reserve</span>
                          <ChevronRight
                            size={13}
                            strokeWidth={2.2}
                            aria-hidden="true"
                          />
                        </>
                      )}
                    </span>
                  </motion.button>
                );
              })}
            </div>
          </article>
        </motion.div>
      </div>
    </section>
  );
}
