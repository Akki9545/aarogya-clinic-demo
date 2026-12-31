"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  ArrowLeft,
  ArrowUpRight,
  Calculator,
  Calendar,
  CalendarCheck2,
  CheckCircle2,
  ChevronDown,
  Clock,
  Crosshair,
  HeartPulse,
  Moon,
  PackageCheck,
  Phone,
  ScanLine,
  ShieldCheck,
  Smile,
  Sparkles,
  Sun,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useMemo, useRef, useState } from "react";
import { useClinicStore } from "@/components/ClinicStoreProvider";
import { SiteMenuButton, SiteNavDrawer } from "@/components/SiteNavDrawer";
import { VoiceAgentWidget } from "@/components/VoiceAgentWidget";
import { useTheme } from "@/components/ThemeProvider";
import { TreatmentArtwork } from "@/components/TreatmentArtwork";
import { buildTelHref } from "@/lib/clinicStore";
import { EASE, INSTANT, SPRING } from "@/lib/motion";
import {
  CONSULTATION_FEE_LABEL,
  PRICE_MODE_FEE_LABELS,
  formatFeeINR,
  formatFeeRangeINR,
} from "@/lib/rates";
import type { TreatmentId } from "@/lib/treatments";
import {
  TREATMENTS_SEO,
  findProcedureForTreatment,
  getTreatmentBySlug,
  type TreatmentSlug,
} from "@/lib/treatmentsSeo";

const TREATMENT_ICONS: Record<TreatmentId, LucideIcon> = {
  implants: Crosshair,
  rct: ShieldCheck,
  aligners: Smile,
  cbct: ScanLine,
};

const TREATMENT_ACCENTS: Record<
  TreatmentId,
  { solid: string; textLight: string; textDark: string; tintLight: string; tintDark: string }
> = {
  implants: {
    solid: "linear-gradient(135deg, #4F46E5 0%, #2563EB 100%)",
    textLight: "#4338CA",
    textDark: "#A5B4FC",
    tintLight: "rgba(79, 70, 229, 0.09)",
    tintDark: "rgba(99, 102, 241, 0.16)",
  },
  rct: {
    solid: "linear-gradient(135deg, #10B981 0%, #059669 100%)",
    textLight: "#047857",
    textDark: "#6EE7B7",
    tintLight: "rgba(16, 185, 129, 0.1)",
    tintDark: "rgba(16, 185, 129, 0.16)",
  },
  aligners: {
    solid: "linear-gradient(135deg, #0EA5E9 0%, #0D9488 100%)",
    textLight: "#0369A1",
    textDark: "#7DD3FC",
    tintLight: "rgba(14, 165, 233, 0.1)",
    tintDark: "rgba(14, 165, 233, 0.16)",
  },
  cbct: {
    solid: "linear-gradient(135deg, #7C3AED 0%, #4F46E5 100%)",
    textLight: "#6D28D9",
    textDark: "#C4B5FD",
    tintLight: "rgba(124, 58, 237, 0.09)",
    tintDark: "rgba(139, 92, 246, 0.16)",
  },
};

/** Props for the live-synced `/treatments/[slug]` detail client view. */
export interface TreatmentDetailPageProps {
  /** URL slug matching an entry in `TREATMENTS_SEO`. */
  slug: TreatmentSlug;
}

/**
 * Interactive treatment SEO detail page synced live with `ClinicStoreProvider`
 * for clinic identity, phone links, and DCI rate-card privacy display modes
 * (`exact`, `range`, or localized `consultation`). Dual-mode, 360px-safe,
 * zero emojis, and strictly reduced-motion aware.
 */
export function TreatmentDetailPage({ slug }: TreatmentDetailPageProps) {
  const { isLight, toggleTheme } = useTheme();
  const { profile, procedures, compliance } = useClinicStore();
  const reduced = useReducedMotion() === true;

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const menuTriggerRef = useRef<HTMLButtonElement>(null);

  const closeDrawer = useCallback(() => {
    setIsDrawerOpen(false);
  }, []);

  const treatment = getTreatmentBySlug(slug) ?? TREATMENTS_SEO[0];
  const otherTreatments = useMemo(
    () => TREATMENTS_SEO.filter((item) => item.slug !== treatment.slug),
    [treatment.slug],
  );

  const feeMatch = useMemo(
    () => findProcedureForTreatment(procedures, treatment),
    [procedures, treatment],
  );

  const priceMode = compliance.rateCardPriceMode;
  const phoneHref = buildTelHref(profile.phoneDisplay);
  const accent = TREATMENT_ACCENTS[treatment.treatmentId];
  const HeroIcon = TREATMENT_ICONS[treatment.treatmentId];
  const accentText = isLight ? accent.textLight : accent.textDark;
  const accentTint = isLight ? accent.tintLight : accent.tintDark;
  const emeraldText = isLight ? "#047857" : "#6EE7B7";
  const bookingHref = `/?treatment=${encodeURIComponent(treatment.bookingTreatmentValue)}#book`;

  const feeLabel = useMemo(() => {
    if (priceMode === "consultation") {
      return PRICE_MODE_FEE_LABELS.consultation.en;
    }
    if (priceMode === "range") {
      return feeMatch.matchedDirectly
        ? PRICE_MODE_FEE_LABELS.range.en
        : "Consultation Band";
    }
    return feeMatch.matchedDirectly ? "Starting Fee" : "Consultation From";
  }, [priceMode, feeMatch.matchedDirectly]);

  const feeDisplay = useMemo(() => {
    if (priceMode === "consultation" || !feeMatch.procedure) {
      return CONSULTATION_FEE_LABEL.en;
    }
    if (priceMode === "range") {
      return formatFeeRangeINR(feeMatch.procedure.startingFee);
    }
    return formatFeeINR(feeMatch.procedure.startingFee);
  }, [priceMode, feeMatch.procedure]);

  const feeNote = useMemo(() => {
    if (priceMode === "consultation") {
      return `Localized: ${CONSULTATION_FEE_LABEL.mr} / ${CONSULTATION_FEE_LABEL.hi}`;
    }
    if (!feeMatch.procedure) {
      return treatment.fallbackFeeNote;
    }
    return feeMatch.matchedDirectly
      ? feeMatch.procedure.note.en
      : treatment.fallbackFeeNote;
  }, [priceMode, feeMatch, treatment.fallbackFeeNote]);

  const cardTransition = reduced ? INSTANT : SPRING.entrance;
  const swapTransition = reduced ? INSTANT : { duration: 0.2, ease: EASE };

  const backdrop = isLight
    ? "linear-gradient(180deg, #FFFFFF 0%, #F8FAFC 48%, #F4F7FB 100%)"
    : [
        "radial-gradient(62% 48% at 50% -10%, rgba(14,165,233,0.16) 0%, transparent 72%)",
        "radial-gradient(48% 42% at 88% 18%, rgba(79,70,229,0.16) 0%, transparent 68%)",
        "radial-gradient(44% 40% at 8% 76%, rgba(16,185,129,0.12) 0%, transparent 70%)",
      ].join(", ");

  return (
    <div className="relative isolate flex min-h-screen flex-col overflow-x-clip">
      {/* Dual-mode ambient backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
        style={{
          backgroundColor: isLight ? "#F8FAFC" : "#060B14",
          backgroundImage: backdrop,
        }}
      >
        <div
          className="absolute -left-24 top-[-6%] h-[380px] w-[380px] rounded-full blur-[96px]"
          style={{
            background: isLight
              ? "rgba(14, 165, 233, 0.18)"
              : "rgba(14, 165, 233, 0.18)",
          }}
        />
        <div
          className="absolute right-[-6%] top-[18%] h-[400px] w-[400px] rounded-full blur-[110px]"
          style={{
            background: isLight
              ? "rgba(79, 70, 229, 0.13)"
              : "rgba(79, 70, 229, 0.18)",
          }}
        />
      </div>

      {/* Compact sticky top bar */}
      <header className="sticky top-0 z-40 px-2.5 pt-2.5 sm:px-4 sm:pt-3">
        <div className="glass-2 mx-auto flex max-w-[1040px] items-center justify-between gap-2 rounded-2xl px-2.5 py-1.5 sm:rounded-full sm:px-3.5 sm:py-2">
          <Link
            href="/"
            className="spatial-focus inline-flex min-h-11 min-w-0 shrink items-center gap-2 rounded-full px-2.5 text-xs font-semibold transition-colors hover:bg-[var(--surface-hover)] sm:px-3.5 sm:text-[13px]"
            style={{ color: "var(--text-primary)" }}
          >
            <ArrowLeft
              size={16}
              strokeWidth={2.2}
              className="shrink-0"
              style={{ color: "var(--accent-primary)" }}
              aria-hidden="true"
            />
            <span className="truncate">Back to Home</span>
          </Link>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <span
              className="hidden max-w-[180px] truncate text-xs font-semibold md:inline"
              style={{ color: "var(--text-secondary)" }}
            >
              {profile.clinicName}
            </span>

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
              className="spatial-focus inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors hover:bg-[var(--surface-hover)]"
              style={{
                backgroundColor: "var(--pill-track-bg)",
                borderTop: "1px solid var(--pill-track-spec)",
                color: "var(--accent-primary)",
              }}
            >
              {isLight ? (
                <Sun size={18} strokeWidth={2} aria-hidden="true" />
              ) : (
                <Moon size={18} strokeWidth={2} aria-hidden="true" />
              )}
            </button>

            <SiteMenuButton
              open={isDrawerOpen}
              onClick={() => setIsDrawerOpen(true)}
              buttonRef={menuTriggerRef}
            />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto flex w-full min-w-0 max-w-[1040px] flex-1 flex-col gap-5 px-4 pt-5 pb-28 sm:gap-6 sm:px-5 sm:pt-7">
        {/* Hero Summary Card */}
        <motion.section
          initial={reduced ? false : { opacity: 1, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={cardTransition}
          aria-labelledby="treatment-page-heading"
          className="glass-1 relative overflow-hidden rounded-[22px] p-4 sm:p-6 xl:p-7"
        >
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
            {/* Left Copy & Live Fee / EMI Strip */}
            <div className="flex flex-col gap-4 lg:col-span-7">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-white"
                  style={{ background: accent.solid }}
                >
                  <HeroIcon size={12} strokeWidth={2.3} aria-hidden="true" />
                  <span>{treatment.code}</span>
                </span>
                <span
                  className="inline-flex items-center gap-1 rounded-full px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.06em]"
                  style={{ backgroundColor: accentTint, color: accentText }}
                >
                  <Sparkles size={11} strokeWidth={2.2} aria-hidden="true" />
                  <span>{treatment.badge}</span>
                </span>
              </div>

              <div className="flex flex-col gap-2">
                <h1
                  id="treatment-page-heading"
                  className="text-[26px] font-bold leading-[1.12] tracking-[-0.025em] sm:text-[34px] xl:text-[40px]"
                  style={{ color: "var(--text-primary)" }}
                >
                  {treatment.title}
                </h1>
                <p
                  className="max-w-[58ch] text-sm leading-relaxed sm:text-[15px]"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {treatment.heroSummary}
                </p>
              </div>

              {/* Duration, Visits, Comfort Protocol Chips */}
              <div className="flex flex-wrap gap-2">
                <span
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold"
                  style={{
                    backgroundColor: "var(--surface-inset-bg)",
                    borderTop: "1px solid var(--surface-hairline)",
                    color: "var(--text-primary)",
                  }}
                >
                  <Clock
                    size={13}
                    strokeWidth={2.2}
                    style={{ color: "var(--accent-primary)" }}
                    aria-hidden="true"
                  />
                  <span className="font-mono tabular-nums">
                    {treatment.durationLabel}
                  </span>
                </span>

                <span
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold"
                  style={{
                    backgroundColor: "var(--surface-inset-bg)",
                    borderTop: "1px solid var(--surface-hairline)",
                    color: "var(--text-primary)",
                  }}
                >
                  <Calendar
                    size={13}
                    strokeWidth={2.2}
                    style={{ color: accentText }}
                    aria-hidden="true"
                  />
                  <span>{treatment.visitsLabel}</span>
                </span>

                <span
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold"
                  style={{
                    backgroundColor: "var(--cat-rest-bg)",
                    color: emeraldText,
                  }}
                >
                  <ShieldCheck size={13} strokeWidth={2.2} aria-hidden="true" />
                  <span>{treatment.comfortProtocol}</span>
                </span>
              </div>

              {/* Live Fee / EMI Strip honoring rateCardPriceMode */}
              <div
                className="flex flex-col gap-3 rounded-[18px] p-4 sm:flex-row sm:items-center sm:justify-between"
                style={{
                  backgroundColor: "var(--surface-inset-bg)",
                  borderTop: "1px solid var(--surface-hairline)",
                  boxShadow: "var(--surface-inset-shadow)",
                }}
                aria-live="polite"
              >
                <div className="min-w-0">
                  <p
                    className="font-mono text-[10px] font-bold uppercase tracking-[0.12em]"
                    style={{ color: "var(--text-tertiary)" }}
                  >
                    {feeLabel}
                  </p>
                  <p
                    className="mt-0.5 font-mono text-xl font-bold tracking-[-0.02em] tabular-nums sm:text-2xl"
                    style={{ color: "var(--text-primary)" }}
                  >
                    {feeDisplay}
                  </p>
                  <p
                    className={`mt-1 text-xs leading-snug ${
                      priceMode === "consultation" ? "font-devanagari" : ""
                    }`}
                    style={{ color: "var(--text-secondary)" }}
                  >
                    {feeNote}
                  </p>
                </div>

                <Link
                  href="/#emi"
                  className="spatial-focus inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-colors hover:bg-[var(--surface-hover)]"
                  style={{
                    backgroundColor: "var(--pill-active-bg)",
                    borderTop: "1px solid var(--pill-active-spec)",
                    color: "var(--accent-primary)",
                  }}
                >
                  <Calculator size={14} strokeWidth={2.1} aria-hidden="true" />
                  <span className="whitespace-nowrap">Check 0% EMI Plan</span>
                </Link>
              </div>
            </div>

            {/* Right Clinical Artwork Showcase */}
            <div className="lg:col-span-5">
              <div className="spatial-stage relative flex flex-col items-center justify-center gap-3 overflow-hidden rounded-[20px] p-4 sm:p-5">
                <div className="flex w-full items-center justify-between gap-2">
                  <span
                    className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em]"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Clinical Overview
                  </span>
                  <span
                    className="inline-flex items-center gap-1 font-mono text-[11px] font-bold tabular-nums"
                    style={{ color: emeraldText }}
                  >
                    <Activity size={12} strokeWidth={2.3} aria-hidden="true" />
                    <span>{treatment.successRate}</span>
                  </span>
                </div>

                <div className="flex w-full items-center justify-center py-2">
                  <TreatmentArtwork
                    treatmentId={treatment.treatmentId}
                    label={treatment.diagramLabel}
                    accent="#0EA5E9"
                    emerald="#10B981"
                    isLight={isLight}
                  />
                </div>

                <p
                  className="text-center font-mono text-[10px] font-medium tracking-[0.05em]"
                  style={{ color: "var(--text-tertiary)" }}
                >
                  {treatment.stageCaption}
                </p>
              </div>
            </div>
          </div>
        </motion.section>

        {/* Who Needs This & Step-by-Step Protocol */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Who Needs This */}
          <motion.section
            initial={reduced ? false : { opacity: 1, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: "some" }}
            transition={cardTransition}
            aria-labelledby="who-needs-heading"
            className="glass-1 flex flex-col gap-4 rounded-[22px] p-4 sm:p-6 lg:col-span-5"
          >
            <div>
              <p
                className="font-mono text-[10px] font-bold uppercase tracking-[0.14em]"
                style={{ color: accentText }}
              >
                Ideal Candidates
              </p>
              <h2
                id="who-needs-heading"
                className="mt-1 text-xl font-bold tracking-[-0.02em]"
                style={{ color: "var(--text-primary)" }}
              >
                Who Needs This
              </h2>
            </div>

            <ul className="flex flex-col gap-2.5">
              {treatment.idealFor.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2.5 rounded-[14px] p-3 text-sm leading-relaxed"
                  style={{
                    backgroundColor: "var(--surface-inset-bg)",
                    borderTop: "1px solid var(--surface-hairline)",
                    color: "var(--text-primary)",
                  }}
                >
                  <CheckCircle2
                    size={16}
                    strokeWidth={2.2}
                    className="mt-0.5 shrink-0"
                    style={{ color: emeraldText }}
                    aria-hidden="true"
                  />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </motion.section>

          {/* Step-by-Step Clinical Protocol */}
          <motion.section
            initial={reduced ? false : { opacity: 1, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: "some" }}
            transition={reduced ? INSTANT : { ...SPRING.entrance, delay: 0.05 }}
            aria-labelledby="protocol-heading"
            className="glass-1 flex flex-col gap-4 rounded-[22px] p-4 sm:p-6 lg:col-span-7"
          >
            <div>
              <p
                className="font-mono text-[10px] font-bold uppercase tracking-[0.14em]"
                style={{ color: "var(--accent-primary)" }}
              >
                Treatment Workflow
              </p>
              <h2
                id="protocol-heading"
                className="mt-1 text-xl font-bold tracking-[-0.02em]"
                style={{ color: "var(--text-primary)" }}
              >
                Step-by-Step Clinical Protocol
              </h2>
            </div>

            <ol className="flex flex-col gap-3">
              {treatment.procedureSteps.map((phase, idx) => (
                <li
                  key={phase.step}
                  className="flex items-start gap-3 rounded-[16px] p-3.5"
                  style={{
                    backgroundColor: "var(--surface-inset-bg)",
                    borderTop: "1px solid var(--surface-hairline)",
                  }}
                >
                  <span
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-xl font-mono text-xs font-bold tabular-nums text-white"
                    style={{ background: accent.solid }}
                    aria-hidden="true"
                  >
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <div className="min-w-0">
                    <h3
                      className="text-sm font-bold leading-snug"
                      style={{ color: "var(--text-primary)" }}
                    >
                      {phase.step}
                    </h3>
                    <p
                      className="mt-1 text-xs leading-relaxed sm:text-[13px]"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      {phase.detail}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </motion.section>
        </div>

        {/* Comfort & Class-B Sterilization Assurance + Matching Post-Op Care */}
        <motion.section
          initial={reduced ? false : { opacity: 1, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: "some" }}
          transition={cardTransition}
          aria-labelledby="sterilization-assurance-heading"
          className="glass-1 flex flex-col gap-4 rounded-[22px] p-4 sm:p-6"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <p
                className="font-mono text-[10px] font-bold uppercase tracking-[0.14em]"
                style={{ color: emeraldText }}
              >
                Safety &amp; Comfort Standard
              </p>
              <h2
                id="sterilization-assurance-heading"
                className="mt-1 text-xl font-bold tracking-[-0.02em]"
                style={{ color: "var(--text-primary)" }}
              >
                Comfort &amp; Class-B Sterilization Assurance
              </h2>
            </div>

            <Link
              href="/about"
              className="spatial-focus inline-flex min-h-11 w-fit shrink-0 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-colors hover:bg-[var(--surface-hover)]"
              style={{
                backgroundColor: "var(--surface-inset-bg)",
                borderTop: "1px solid var(--surface-hairline)",
                color: "var(--accent-primary)",
              }}
            >
              <span>Full Sterilization Protocol</span>
              <ArrowUpRight size={14} strokeWidth={2} aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div
              className="flex items-start gap-3 rounded-[16px] p-3.5"
              style={{
                backgroundColor: "var(--surface-inset-bg)",
                borderTop: "1px solid var(--surface-hairline)",
              }}
            >
              <span
                className="grid h-9 w-9 shrink-0 place-items-center rounded-xl"
                style={{
                  backgroundColor: "var(--cat-rest-bg)",
                  color: emeraldText,
                }}
                aria-hidden="true"
              >
                <ShieldCheck size={17} strokeWidth={2.2} />
              </span>
              <div className="min-w-0">
                <p
                  className="text-xs font-bold"
                  style={{ color: "var(--text-primary)" }}
                >
                  {treatment.comfortProtocol}
                </p>
                <p
                  className="mt-0.5 text-xs leading-relaxed"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Gentle, calm pain-control protocols tailored for anxious patients.
                </p>
              </div>
            </div>

            <div
              className="flex items-start gap-3 rounded-[16px] p-3.5"
              style={{
                backgroundColor: "var(--surface-inset-bg)",
                borderTop: "1px solid var(--surface-hairline)",
              }}
            >
              <span
                className="grid h-9 w-9 shrink-0 place-items-center rounded-xl"
                style={{
                  backgroundColor: "var(--cat-diag-bg)",
                  color: "var(--cat-diag-text)",
                }}
                aria-hidden="true"
              >
                <PackageCheck size={17} strokeWidth={2.2} />
              </span>
              <div className="min-w-0">
                <p
                  className="text-xs font-bold"
                  style={{ color: "var(--text-primary)" }}
                >
                  Sealed Single-Use Pouches
                </p>
                <p
                  className="mt-0.5 text-xs leading-relaxed"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Every instrument tray is unsealed chairside with verified indicators.
                </p>
              </div>
            </div>

            <div
              className="flex items-start gap-3 rounded-[16px] p-3.5"
              style={{
                backgroundColor: "var(--surface-inset-bg)",
                borderTop: "1px solid var(--surface-hairline)",
              }}
            >
              <span
                className="grid h-9 w-9 shrink-0 place-items-center rounded-xl"
                style={{
                  backgroundColor: "var(--cat-imp-bg)",
                  color: "var(--cat-imp-text)",
                }}
                aria-hidden="true"
              >
                <Activity size={17} strokeWidth={2.2} />
              </span>
              <div className="min-w-0">
                <p
                  className="text-xs font-bold"
                  style={{ color: "var(--text-primary)" }}
                >
                  Class-B Vacuum Autoclave
                </p>
                <p
                  className="mt-0.5 text-xs leading-relaxed"
                  style={{ color: "var(--text-secondary)" }}
                >
                  European triple-vacuum steam sterilization backed by spore audits.
                </p>
              </div>
            </div>
          </div>

          {treatment.relatedCareKey ? (
            <div
              className="flex flex-col gap-3 rounded-[16px] p-3.5 sm:flex-row sm:items-center sm:justify-between"
              style={{
                backgroundColor: "var(--cat-rest-bg)",
              }}
            >
              <div className="flex items-start gap-2.5">
                <HeartPulse
                  size={18}
                  strokeWidth={2.1}
                  className="mt-0.5 shrink-0"
                  style={{ color: emeraldText }}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <p
                    className="text-xs font-bold sm:text-[13px]"
                    style={{ color: "var(--text-primary)" }}
                  >
                    Tri-Lingual Post-Op Care Guide Ready
                  </p>
                  <p
                    className="text-xs"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Read recovery do&apos;s, don&apos;ts, and urgent signs in English, Marathi, or Hindi.
                  </p>
                </div>
              </div>

              <Link
                href={`/care?procedure=${encodeURIComponent(treatment.relatedCareKey)}`}
                className="spatial-focus inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-full px-4 text-xs font-semibold text-white"
                style={{ background: "var(--grad-emerald)" }}
              >
                <span>Open Care Guide</span>
                <ArrowUpRight size={14} strokeWidth={2.2} aria-hidden="true" />
              </Link>
            </div>
          ) : null}
        </motion.section>

        {/* Accessible Interactive Patient FAQs Accordion */}
        <motion.section
          initial={reduced ? false : { opacity: 1, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: "some" }}
          transition={cardTransition}
          aria-labelledby="faqs-heading"
          className="glass-1 flex flex-col gap-4 rounded-[22px] p-4 sm:p-6"
        >
          <div>
            <p
              className="font-mono text-[10px] font-bold uppercase tracking-[0.14em]"
              style={{ color: "var(--accent-primary)" }}
            >
              Common Questions
            </p>
            <h2
              id="faqs-heading"
              className="mt-1 text-xl font-bold tracking-[-0.02em]"
              style={{ color: "var(--text-primary)" }}
            >
              Patient FAQs
            </h2>
          </div>

          <div className="flex flex-col gap-2.5">
            {treatment.faqs.map((faq, idx) => {
              const isOpen = openFaqIndex === idx;
              const triggerId = `faq-btn-${treatment.slug}-${idx}`;
              const panelId = `faq-panel-${treatment.slug}-${idx}`;

              return (
                <div
                  key={faq.q}
                  className="overflow-hidden rounded-[16px]"
                  style={{
                    backgroundColor: "var(--surface-inset-bg)",
                    borderTop: "1px solid var(--surface-hairline)",
                  }}
                >
                  <h3>
                    <button
                      id={triggerId}
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() =>
                        setOpenFaqIndex((prev) => (prev === idx ? null : idx))
                      }
                      className="spatial-focus flex min-h-12 w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left text-sm font-semibold transition-colors hover:bg-[var(--surface-hover)]"
                      style={{ color: "var(--text-primary)" }}
                    >
                      <span className="min-w-0 leading-snug">{faq.q}</span>
                      <motion.span
                        animate={{ rotate: isOpen ? 180 : 0 }}
                        transition={swapTransition}
                        className="shrink-0"
                        style={{ color: "var(--accent-primary)" }}
                        aria-hidden="true"
                      >
                        <ChevronDown size={18} strokeWidth={2.2} />
                      </motion.span>
                    </button>
                  </h3>

                  <AnimatePresence initial={false}>
                    {isOpen ? (
                      <motion.div
                        id={panelId}
                        role="region"
                        aria-labelledby={triggerId}
                        initial={reduced ? false : { opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={reduced ? undefined : { opacity: 0, y: -4 }}
                        transition={swapTransition}
                        className="px-4 pb-4 pt-0.5 text-xs leading-relaxed sm:text-[13.5px]"
                        style={{ color: "var(--text-secondary)" }}
                      >
                        {faq.a}
                      </motion.div>
                    ) : null}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </motion.section>

        {/* Explore Other Treatments — 3-Card Switcher */}
        <section
          aria-labelledby="other-treatments-heading"
          className="flex flex-col gap-3"
        >
          <h2
            id="other-treatments-heading"
            className="px-0.5 text-lg font-bold tracking-[-0.02em]"
            style={{ color: "var(--text-primary)" }}
          >
            Explore Other Treatments
          </h2>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {otherTreatments.map((item) => {
              const Icon = TREATMENT_ICONS[item.treatmentId];
              const itemAccent = TREATMENT_ACCENTS[item.treatmentId];
              const itemText = isLight
                ? itemAccent.textLight
                : itemAccent.textDark;
              const itemTint = isLight
                ? itemAccent.tintLight
                : itemAccent.tintDark;

              return (
                <Link
                  key={item.slug}
                  href={`/treatments/${item.slug}`}
                  className="glass-1 spatial-focus group flex min-h-11 flex-col justify-between gap-3 rounded-[18px] p-4 transition-transform hover:-translate-y-0.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className="grid h-9 w-9 shrink-0 place-items-center rounded-xl"
                      style={{ backgroundColor: itemTint, color: itemText }}
                      aria-hidden="true"
                    >
                      <Icon size={17} strokeWidth={2.1} />
                    </span>
                    <span
                      className="font-mono text-[10px] font-bold tabular-nums"
                      style={{ color: itemText }}
                    >
                      {item.durationLabel}
                    </span>
                  </div>

                  <div className="min-w-0">
                    <p
                      className="text-sm font-bold leading-snug"
                      style={{ color: "var(--text-primary)" }}
                    >
                      {item.shortTitle}
                    </p>
                    <p
                      className="mt-1 inline-flex items-center gap-1 text-xs font-semibold"
                      style={{ color: "var(--accent-primary)" }}
                    >
                      <span>View Protocol &amp; FAQs</span>
                      <ArrowUpRight
                        size={13}
                        strokeWidth={2.2}
                        className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                        aria-hidden="true"
                      />
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Compact SEO Footer */}
        <footer
          aria-label="Clinic details"
          className="glass-1 flex flex-col items-center justify-between gap-2 rounded-[18px] px-4 py-3 text-center sm:flex-row sm:text-left"
        >
          <p
            className="text-xs font-semibold"
            style={{ color: "var(--text-primary)" }}
          >
            {profile.clinicFullName}
          </p>
          <p
            className="font-mono text-[11px]"
            style={{ color: "var(--text-secondary)" }}
          >
            {profile.locationShort} &bull; Reg. {profile.registrationNumber}
          </p>
        </footer>
      </main>

      {/* Sticky Mobile / Bottom Action Bar */}
      <div
        className="fixed inset-x-0 bottom-0 z-40 px-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-4"
        aria-label="Treatment quick actions"
      >
        <div className="glass-2 mx-auto flex max-w-[760px] items-center gap-2 rounded-2xl p-2 sm:rounded-full sm:px-3">
          <Link
            href={bookingHref}
            className="cta-primary spatial-focus inline-flex min-h-11 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full px-3 text-xs font-bold sm:gap-2 sm:px-4 sm:text-[13px]"
          >
            <CalendarCheck2
              size={16}
              strokeWidth={2.2}
              className="shrink-0"
              aria-hidden="true"
            />
            <span className="truncate">Book This Treatment</span>
          </Link>

          <a
            href={phoneHref}
            className="spatial-focus inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-full px-3.5 text-xs font-bold text-white sm:px-5 sm:text-[13px]"
            style={{
              background: "var(--grad-emerald)",
              boxShadow: "0 8px 20px -8px rgba(16, 185, 129, 0.5)",
            }}
          >
            <Phone size={15} strokeWidth={2.2} aria-hidden="true" />
            <span className="whitespace-nowrap">Call Clinic</span>
          </a>
        </div>
      </div>

      <SiteNavDrawer
        open={isDrawerOpen}
        onClose={closeDrawer}
        returnFocusRef={menuTriggerRef}
      />

      {/* AI voice receptionist launcher (page keeps a sticky bottom bar on desktop) */}
      <VoiceAgentWidget stickyBarOnDesktop />
    </div>
  );
}
