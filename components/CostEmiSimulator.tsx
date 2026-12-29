"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowDownRight,
  BadgePercent,
  Calculator,
  Check,
  MessageCircle,
  ShieldCheck,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { useClinicStore } from "@/components/ClinicStoreProvider";
import {
  OdometerNumber,
  PriceDropTag,
  VelocityTiltSlider,
} from "@/components/MotionPrimitives";
import { useTheme } from "@/components/ThemeProvider";
import {
  EMI_RANGE,
  EMI_TENURES,
  PREVENTIVE_BUNDLE,
  TREATMENT_PRESETS,
  buildPlanWhatsAppHref,
  formatINR,
} from "@/lib/emi";
import { EASE, INSTANT, SPRING } from "@/lib/motion";

const CYAN_HEX = "#0EA5E9";
const COBALT_HEX = "#2563EB";
const ROSE_HEX = "#F43F5E";
const DARK_INK = "#F1F5F9";
const LIGHT_INK = "#0F172A";

/** Props for the interactive CostEmiSimulator section. */
export interface CostEmiSimulatorProps {
  /** Initial treatment estimate in INR (defaults to Dental Implant at 28000). */
  initialAmount?: number;
  /** Initial tenure in months, or 0 for Full Pay (defaults to 6). */
  initialTenureMonths?: number;
}

/**
 * Treatment Cost & 0% EMI Simulator.
 * Pairs a cyan-cobalt VelocityTiltSlider, vivid coral -22% PriceDropTag
 * bundle toggle, subtle indigo-gradient EMI hero OdometerNumber, and a rich
 * emerald WhatsApp handoff button. Dual-mode and 360px-safe.
 */
export function CostEmiSimulator({
  initialAmount = EMI_RANGE.defaultAmount,
  initialTenureMonths = EMI_RANGE.defaultTenureMonths,
}: CostEmiSimulatorProps) {
  const { isLight } = useTheme();
  const { profile, compliance } = useClinicStore();
  const reduced = useReducedMotion() === true;
  const showBundleSavingsBadge = compliance.showBundleSavingsBadge;

  const [treatmentAmount, setTreatmentAmount] = useState<number>(initialAmount);
  const [tenureMonths, setTenureMonths] = useState<number>(initialTenureMonths);
  const [includeBundle, setIncludeBundle] = useState<boolean>(false);

  const sliderHostRef = useRef<HTMLDivElement>(null);
  const [sliderWidth, setSliderWidth] = useState<number>(280);

  useEffect(() => {
    const host = sliderHostRef.current;
    if (!host) return;

    const updateWidth = () => {
      const next = Math.max(200, Math.floor(host.clientWidth));
      setSliderWidth((prev) => (prev === next ? prev : next));
    };

    updateWidth();

    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", updateWidth, { passive: true });
      return () => window.removeEventListener("resize", updateWidth);
    }

    const observer = new ResizeObserver(updateWidth);
    observer.observe(host);
    return () => observer.disconnect();
  }, []);

  const primaryInkHex = isLight ? LIGHT_INK : DARK_INK;
  const emeraldTextHex = isLight ? "#059669" : "#10B981";
  const indigoGradient = isLight
    ? "linear-gradient(135deg, #2563EB 0%, #4F46E5 60%, #0EA5E9 100%)"
    : "linear-gradient(135deg, #60A5FA 0%, #818CF8 55%, #38BDF8 100%)";

  const matchedPreset = useMemo(
    () => TREATMENT_PRESETS.find((preset) => preset.amount === treatmentAmount) ?? null,
    [treatmentAmount],
  );

  const bundleCost = includeBundle ? PREVENTIVE_BUNDLE.discountedPrice : 0;
  const totalAmount = treatmentAmount + bundleCost;
  const isFullPay = tenureMonths === 0;
  const monthlyEmi = isFullPay ? totalAmount : Math.round(totalAmount / tenureMonths);

  const whatsappHref = useMemo(
    () =>
      buildPlanWhatsAppHref({
        treatmentAmount,
        presetLabel: matchedPreset?.label ?? null,
        includeBundle,
        tenureMonths,
        totalAmount,
        monthlyEmi,
        whatsappNumber: profile.whatsappNumber,
        clinicName: profile.clinicFullName,
      }),
    [
      treatmentAmount,
      matchedPreset,
      includeBundle,
      tenureMonths,
      totalAmount,
      monthlyEmi,
      profile.whatsappNumber,
      profile.clinicFullName,
    ],
  );

  const scrollToRates = useCallback(() => {
    const target = document.getElementById("rates");
    if (!target) return;
    target.scrollIntoView({
      behavior: reduced ? "auto" : "smooth",
      block: "start",
    });
    if (window.location.hash !== "#rates") {
      window.history.replaceState(null, "", "#rates");
    }
  }, [reduced]);

  const handleTenureKeyDown = useCallback(
    (event: ReactKeyboardEvent<HTMLButtonElement>, index: number) => {
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
      event.preventDefault();
      const offset = event.key === "ArrowRight" ? 1 : -1;
      const nextIndex = (index + offset + EMI_TENURES.length) % EMI_TENURES.length;
      setTenureMonths(EMI_TENURES[nextIndex].months);
    },
    [],
  );

  const cardTransition = reduced ? INSTANT : SPRING.entrance;
  const pillTransition = reduced ? INSTANT : SPRING.entrance;
  const rowTransition = reduced ? INSTANT : { duration: 0.22, ease: EASE };

  return (
    <section
      id="emi"
      aria-labelledby="heading-emi"
      className="scroll-mt-32 xl:scroll-mt-24"
    >
      <motion.div
        initial={reduced ? false : { opacity: 1, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: "some" }}
        transition={cardTransition}
        className="glass-1 relative flex flex-col gap-5 overflow-hidden rounded-[22px] p-4 sm:gap-6 sm:p-6 xl:p-7"
      >
        {/* Soft ambient color orbs behind glass */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-20 -top-20 h-60 w-60 rounded-full blur-3xl"
          style={{ background: "rgba(37, 99, 235, 0.14)" }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-20 -left-16 h-56 w-56 rounded-full blur-3xl"
          style={{ background: "rgba(14, 165, 233, 0.14)" }}
        />

        {/* Section Header */}
        <div className="relative z-10 flex flex-col gap-3">
          <div
            className="inline-flex w-fit max-w-full items-center gap-2 rounded-full px-3.5 py-1.5"
            style={{
              background: isLight
                ? "linear-gradient(135deg, rgba(224,242,254,0.82) 0%, rgba(224,231,255,0.82) 100%)"
                : "linear-gradient(135deg, rgba(14,165,233,0.18) 0%, rgba(79,70,229,0.18) 100%)",
              boxShadow: "inset 0 1px 0 rgba(255,255,255,0.45)",
            }}
          >
            <Calculator
              size={14}
              strokeWidth={2.2}
              className="shrink-0"
              style={{ color: "var(--accent-indigo)" }}
              aria-hidden="true"
            />
            <span
              className="font-mono text-[10px] font-semibold uppercase tracking-[0.09em] sm:text-[11px]"
              style={{ color: "var(--text-primary)" }}
            >
              Transparent Pricing &bull; 0% Interest EMI
            </span>
          </div>

          <h2
            id="heading-emi"
            className="text-[24px] font-bold leading-[1.15] tracking-[-0.025em] sm:text-[32px] xl:text-[36px]"
            style={{ color: "var(--text-primary)" }}
          >
            Estimate Your Treatment &amp;{" "}
            <span className="text-gradient-brand">Monthly Plan.</span>
          </h2>

          <p
            className="max-w-[62ch] text-sm leading-relaxed sm:text-[15px]"
            style={{ color: "var(--text-secondary)" }}
          >
            Adjust the estimate slider or pick a common procedure for instant
            zero-cost monthly clarity with zero hidden clinic charges.
          </p>
        </div>

        {/* 12-Column Glass Cockpit Split */}
        <div className="relative z-10 grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-stretch xl:gap-6">
          {/* Left Interactive Controls Stage (7 cols on lg+) */}
          <div className="flex min-w-0 flex-col gap-4 sm:gap-5 lg:col-span-7">
            {/* 4 Quick Treatment Preset Pills */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2 px-0.5">
                <span
                  className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] sm:text-[11px]"
                  style={{ color: "var(--text-tertiary)" }}
                >
                  Quick Treatment Presets
                </span>
                <span
                  className="font-mono text-[10px] font-semibold tabular-nums sm:text-[11px]"
                  style={{ color: matchedPreset ? "var(--accent-indigo)" : "var(--text-tertiary)" }}
                >
                  {matchedPreset ? "Preset Active" : "Custom Value"}
                </span>
              </div>

              <div
                role="group"
                aria-label="Quick treatment cost presets"
                className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-2.5"
              >
                {TREATMENT_PRESETS.map((preset) => {
                  const isActive = treatmentAmount === preset.amount;

                  return (
                    <motion.button
                      key={preset.id}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => setTreatmentAmount(preset.amount)}
                      whileTap={reduced ? undefined : { scale: 0.97 }}
                      transition={SPRING.pop}
                      className="spatial-focus relative flex min-h-14 min-w-0 cursor-pointer flex-col items-start justify-between rounded-[16px] px-3.5 py-2.5 text-left transition-colors"
                      style={{
                        backgroundColor: "var(--surface-inset-bg)",
                      }}
                    >
                      {isActive ? (
                        <motion.span
                          layoutId="emi-preset-active"
                          transition={pillTransition}
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 rounded-[16px]"
                          style={{
                            background: "var(--grad-brand)",
                            boxShadow: "0 10px 24px -10px rgba(14, 165, 233, 0.5)",
                          }}
                        />
                      ) : null}

                      <span
                        className="relative z-10 text-[12px] font-bold leading-tight"
                        style={{ color: isActive ? "#FFFFFF" : "var(--text-primary)" }}
                      >
                        {preset.label}
                      </span>
                      <span
                        className="relative z-10 mt-1.5 font-mono text-[11px] font-bold tabular-nums"
                        style={{
                          color: isActive
                            ? "rgba(255,255,255,0.92)"
                            : "var(--accent-primary)",
                        }}
                      >
                        {formatINR(preset.amount)}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* Borderless Tonal VelocityTiltSlider Showcase Stage */}
            <div className="spatial-stage relative rounded-[20px] px-3 sm:px-5">
              <div className="flex flex-wrap items-center justify-between gap-2 pt-4">
                <div className="flex items-center gap-2">
                  <span
                    className="inline-block h-2.5 w-2.5 rounded-full"
                    style={{
                      background: "linear-gradient(135deg, #0EA5E9 0%, #2563EB 100%)",
                      boxShadow: "0 0 10px rgba(14, 165, 233, 0.6)",
                    }}
                    aria-hidden="true"
                  />
                  <span
                    className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] sm:text-[11px]"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Treatment Estimate
                  </span>
                </div>
                <span
                  className="font-mono text-[10px] font-medium tabular-nums sm:text-[11px]"
                  style={{ color: "var(--text-tertiary)" }}
                >
                  Drag smoothly &bull; {formatINR(EMI_RANGE.step)} step
                </span>
              </div>

              <div className="pb-6 pt-16">
                <div ref={sliderHostRef} className="w-full touch-none">
                  <VelocityTiltSlider
                    value={treatmentAmount}
                    min={EMI_RANGE.min}
                    max={EMI_RANGE.max}
                    step={EMI_RANGE.step}
                    width={sliderWidth}
                    capsuleWidth={98}
                    accent={CYAN_HEX}
                    secondaryAccent={COBALT_HEX}
                    showGlow={!isLight}
                    ariaLabel="Treatment cost estimate in Indian Rupees"
                    formatValue={formatINR}
                    onChange={setTreatmentAmount}
                    className="touch-none"
                  />
                </div>

                <div className="mt-1 flex items-center justify-between px-0.5 font-mono text-[11px] font-semibold tabular-nums">
                  <span style={{ color: "var(--text-tertiary)" }}>
                    {formatINR(EMI_RANGE.min)}
                  </span>
                  <span
                    className="hidden sm:inline"
                    style={{ color: "var(--accent-primary)" }}
                  >
                    {formatINR(Math.round((EMI_RANGE.min + EMI_RANGE.max) / 2))}
                  </span>
                  <span style={{ color: "var(--accent-indigo)" }}>
                    {formatINR(EMI_RANGE.max)}
                  </span>
                </div>
              </div>
            </div>

            {/* 0% EMI Tenure Segmented Pill Bar */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2 px-0.5">
                <span
                  className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] sm:text-[11px]"
                  style={{ color: "var(--text-tertiary)" }}
                >
                  0% EMI Tenure
                </span>
                <span
                  className="rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.08em]"
                  style={{
                    backgroundColor: "var(--cat-rest-bg)",
                    color: emeraldTextHex,
                  }}
                >
                  Zero Interest
                </span>
              </div>

              <div
                role="radiogroup"
                aria-label="Select 0% EMI tenure"
                className="grid grid-cols-5 gap-1 rounded-2xl p-1"
                style={{
                  backgroundColor: "var(--pill-track-bg)",
                  boxShadow: "var(--surface-inset-shadow)",
                }}
              >
                {EMI_TENURES.map((option, index) => {
                  const isActive = tenureMonths === option.months;

                  return (
                    <motion.button
                      key={option.months}
                      type="button"
                      role="radio"
                      aria-checked={isActive}
                      tabIndex={isActive ? 0 : -1}
                      onClick={() => setTenureMonths(option.months)}
                      onKeyDown={(event) => handleTenureKeyDown(event, index)}
                      whileTap={reduced ? undefined : { scale: 0.96 }}
                      transition={SPRING.pop}
                      className="spatial-focus relative flex min-h-11 min-w-0 cursor-pointer items-center justify-center rounded-xl px-1 py-2 text-center transition-colors"
                    >
                      {isActive ? (
                        <motion.span
                          layoutId="emi-tenure-active"
                          transition={pillTransition}
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 rounded-xl"
                          style={{
                            background: "var(--grad-indigo)",
                            boxShadow: "0 8px 20px -8px rgba(79, 70, 229, 0.52)",
                          }}
                        />
                      ) : null}
                      <span
                        className="relative z-10 text-[11px] font-bold leading-tight sm:whitespace-nowrap sm:text-xs"
                        style={{
                          color: isActive ? "#FFFFFF" : "var(--text-secondary)",
                        }}
                      >
                        {option.label}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* Interactive Preventive Care Bundle Add-On Card (vivid coral -22% DeltaBadge) */}
            <motion.button
              type="button"
              role="switch"
              aria-checked={includeBundle}
              onClick={() => setIncludeBundle((prev) => !prev)}
              whileTap={reduced ? undefined : { scale: 0.99 }}
              transition={SPRING.pop}
              className="spatial-focus group relative flex min-h-[104px] w-full cursor-pointer flex-col gap-3 rounded-[20px] p-4 text-left transition-all sm:flex-row sm:items-center sm:justify-between"
              style={{
                background: includeBundle
                  ? isLight
                    ? "linear-gradient(135deg, rgba(255,241,242,0.92) 0%, rgba(236,253,245,0.88) 100%)"
                    : "linear-gradient(135deg, rgba(244,63,94,0.16) 0%, rgba(16,185,129,0.12) 100%)"
                  : "var(--surface-inset-bg)",
                boxShadow: includeBundle
                  ? "0 12px 32px -12px rgba(244, 63, 94, 0.28), inset 0 1px 0 rgba(255,255,255,0.55)"
                  : "var(--surface-inset-shadow)",
              }}
            >
              <div className="flex min-w-0 flex-1 items-start gap-3">
                <span
                  aria-hidden="true"
                  className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg transition-all"
                  style={
                    includeBundle
                      ? {
                          background: "var(--grad-emerald)",
                          color: "#FFFFFF",
                          boxShadow: "0 4px 12px -2px rgba(16,185,129,0.5)",
                        }
                      : {
                          backgroundColor: "var(--pill-track-bg)",
                          color: "transparent",
                          boxShadow: "inset 0 0 0 1.5px rgba(148,163,184,0.45)",
                        }
                  }
                >
                  <Check size={14} strokeWidth={3} />
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span
                      className="text-[14px] font-bold leading-snug tracking-[-0.01em]"
                      style={{ color: "var(--text-primary)" }}
                    >
                      {PREVENTIVE_BUNDLE.title}
                    </span>
                    {includeBundle ? (
                      <span
                        className="badge-brand inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.06em]"
                        style={{
                          backgroundColor: "var(--queue-pill-bg)",
                          color: emeraldTextHex,
                        }}
                      >
                        <BadgePercent size={11} strokeWidth={2.3} aria-hidden="true" />
                        Added
                      </span>
                    ) : null}
                  </div>
                  <p
                    className="mt-1 text-xs leading-relaxed"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    {PREVENTIVE_BUNDLE.subtitle}
                  </p>
                </div>
              </div>

              <div className="shrink-0 self-start pl-9 sm:self-center sm:pl-0">
                <PriceDropTag
                  original={PREVENTIVE_BUNDLE.originalPrice}
                  discounted={PREVENTIVE_BUNDLE.discountedPrice}
                  currency="₹"
                  accent={isLight ? "#0284C7" : "#38BDF8"}
                  deltaAccent={ROSE_HEX}
                  deltaGradient="linear-gradient(135deg, #F43F5E 0%, #FB7185 52%, #F97316 100%)"
                  showGlow={!isLight}
                  showSavingsBadge={showBundleSavingsBadge}
                  className="px-3.5 py-2.5"
                />
              </div>
            </motion.button>
          </div>

          {/* Right Live Breakdown Glass Card (5 cols on lg+) */}
          <aside
            aria-label="Live payment and EMI breakdown"
            className="glass-2 flex min-w-0 flex-col justify-between gap-5 rounded-[22px] p-4 sm:p-6 lg:col-span-5"
          >
            <div className="flex flex-col gap-5">
              {/* Top summary badge */}
              <div className="flex items-center justify-between gap-2">
                <span
                  className="badge-brand inline-flex max-w-full items-center gap-1.5 rounded-2xl px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.04em] sm:rounded-full sm:text-[11px] sm:tracking-[0.08em]"
                  style={{
                    backgroundColor: "var(--queue-pill-bg)",
                    color: emeraldTextHex,
                  }}
                >
                  <ShieldCheck size={13} strokeWidth={2.3} aria-hidden="true" />
                  <span>
                    {isFullPay
                      ? "Instant Full-Pay Summary"
                      : "0% Interest • Zero Processing Fee"}
                  </span>
                </span>
              </div>

              {/* Hero Live Metric readout bay — subtle cobalt-indigo gradient */}
              <div
                className="rounded-[20px] px-4 py-5 sm:px-5 sm:py-6"
                style={{
                  background: isLight
                    ? "linear-gradient(135deg, rgba(224,242,254,0.72) 0%, rgba(238,242,255,0.88) 100%)"
                    : "linear-gradient(135deg, rgba(14,165,233,0.14) 0%, rgba(79,70,229,0.2) 100%)",
                  boxShadow: isLight
                    ? "0 12px 32px -14px rgba(37,99,235,0.2), inset 0 1px 0 rgba(255,255,255,0.9)"
                    : "0 12px 32px -14px rgba(79,70,229,0.34), inset 0 1px 0 rgba(255,255,255,0.1)",
                }}
              >
                <p
                  className="font-mono text-[11px] font-bold uppercase tracking-[0.14em]"
                  style={{ color: "var(--accent-indigo)" }}
                >
                  {isFullPay ? "Total Payable" : "Estimated Monthly EMI"}
                </p>

                <div
                  className="mt-3 flex items-center overflow-hidden"
                  aria-live="polite"
                  aria-atomic="true"
                >
                  <OdometerNumber
                    value={isFullPay ? totalAmount : monthlyEmi}
                    thousandsSeparator
                    prefix="₹"
                    suffix={isFullPay ? undefined : "\u00A0/\u00A0mo"}
                    size={46}
                    accent={isLight ? "#2563EB" : "#60A5FA"}
                    gradient={indigoGradient}
                    className="justify-start font-mono font-bold"
                  />
                </div>

                <p
                  className="mt-2.5 text-xs leading-relaxed"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {isFullPay
                    ? "One-time settlement at the clinic desk with itemized GST-exempt medical receipt."
                    : `Split cleanly into ${tenureMonths} equal monthly payments at 0% interest.`}
                </p>
              </div>

              {/* Airy Breakdown Rows */}
              <dl className="flex flex-col gap-2">
                <div
                  className="flex items-start justify-between gap-3 rounded-2xl px-3.5 py-3"
                  style={{ backgroundColor: "var(--surface-inset-bg)" }}
                >
                  <dt className="min-w-0">
                    <span
                      className="block text-sm font-medium"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      Selected Treatment Estimate
                    </span>
                    <span
                      className="mt-0.5 block font-mono text-[11px] font-semibold"
                      style={{ color: "var(--accent-primary)" }}
                    >
                      {matchedPreset ? matchedPreset.label : "Custom Estimate"}
                    </span>
                  </dt>
                  <dd
                    className="shrink-0 font-mono text-sm font-bold tabular-nums"
                    style={{ color: "var(--text-primary)" }}
                  >
                    {formatINR(treatmentAmount)}
                  </dd>
                </div>

                <AnimatePresence initial={false}>
                  {includeBundle ? (
                    <motion.div
                      key="bundle-row"
                      initial={reduced ? false : { opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reduced ? undefined : { opacity: 0, y: -6 }}
                      transition={rowTransition}
                      className="flex items-start justify-between gap-3 rounded-2xl px-3.5 py-3"
                      style={{ backgroundColor: "rgba(244, 63, 94, 0.08)" }}
                    >
                      <dt className="min-w-0">
                        <span
                          className="block text-sm font-medium"
                          style={{ color: "var(--text-secondary)" }}
                        >
                          Preventive Bundle
                        </span>
                        <span
                          className="mt-0.5 block font-mono text-[11px] font-bold"
                          style={{ color: "var(--accent-rose)" }}
                        >
                          Saved {formatINR(PREVENTIVE_BUNDLE.savings)}
                        </span>
                      </dt>
                      <dd
                        className="shrink-0 font-mono text-sm font-bold tabular-nums"
                        style={{ color: "var(--text-primary)" }}
                      >
                        {formatINR(PREVENTIVE_BUNDLE.discountedPrice)}
                      </dd>
                    </motion.div>
                  ) : null}
                </AnimatePresence>

                <div
                  className="flex items-center justify-between gap-3 rounded-2xl px-3.5 py-3"
                  style={{ backgroundColor: "var(--surface-inset-bg)" }}
                >
                  <dt
                    className="text-sm font-bold"
                    style={{ color: "var(--text-primary)" }}
                  >
                    Total Treatment Value
                  </dt>
                  <dd className="shrink-0">
                    <OdometerNumber
                      value={totalAmount}
                      thousandsSeparator
                      prefix="₹"
                      size={26}
                      accent={primaryInkHex}
                      className="font-mono font-bold"
                    />
                  </dd>
                </div>

                <div className="flex items-center justify-between gap-3 px-3.5 py-1.5">
                  <dt
                    className="text-sm font-medium"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Interest Charged
                  </dt>
                  <dd
                    className="shrink-0 font-mono text-xs font-bold tabular-nums sm:text-sm"
                    style={{ color: emeraldTextHex }}
                  >
                    {"₹0 — 0% Clinic EMI"}
                  </dd>
                </div>
              </dl>
            </div>

            {/* Action Buttons — Rich Emerald WhatsApp CTA */}
            <div className="flex flex-col gap-2.5 pt-1">
              <motion.a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                whileTap={reduced ? undefined : { scale: 0.97 }}
                transition={SPRING.pop}
                className="cta-whatsapp-emi spatial-focus inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold"
              >
                <MessageCircle size={18} strokeWidth={2.1} aria-hidden="true" />
                <span>Get This Plan on WhatsApp</span>
              </motion.a>

              <motion.button
                type="button"
                onClick={scrollToRates}
                whileTap={reduced ? undefined : { scale: 0.97 }}
                transition={SPRING.pop}
                className="glass-1 spatial-focus inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full px-5 py-3 text-center text-[13px] font-semibold transition-colors"
                style={{ color: "var(--text-primary)" }}
              >
                <span>Compare Full 3-Language Rate Card</span>
                <ArrowDownRight
                  size={16}
                  strokeWidth={2.1}
                  style={{ color: "var(--accent-primary)" }}
                  aria-hidden="true"
                />
              </motion.button>
            </div>
          </aside>
        </div>
      </motion.div>
    </section>
  );
}
