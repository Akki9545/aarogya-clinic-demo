"use client";

import { motion, useReducedMotion } from "framer-motion";
import {
  Heart,
  HeartPulse,
  MessageCircle,
  PackageCheck,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useMemo, useState } from "react";
import {
  BarLabelsChart,
  LiquidHeart,
  LiquidProgressRing,
  OdometerNumber,
} from "@/components/MotionPrimitives";
import { useTheme } from "@/components/ThemeProvider";
import {
  CARE_EYEBROW,
  CARE_HEART_FILL_LEVELS,
  CARE_HEART_STAGES,
  CARE_INITIAL_COUNT,
  CARE_STERILIZATION_INDEX,
  CARE_TRUST_PILLS,
  CARE_YOY_LABEL,
  MONTHLY_SMILES_DATA,
  MONTHLY_SMILES_TOTAL,
} from "@/lib/care";
import { INSTANT, SPRING } from "@/lib/motion";

const TRUST_PILL_ICONS = [ShieldCheck, PackageCheck, MessageCircle] as const;

/** Props for the Step 6 TrustCareBento section (#care). */
export interface TrustCareBentoProps {
  /** Starting patient appreciation counter value (defaults to 1,248). */
  initialCareCount?: number;
}

/**
 * Spatial Bento Grid (#care) featuring the realistic 3D pre-filled (68%)
 * LiquidHeart on a metallic studio pedestal, emerald-to-cyan
 * LiquidProgressRing (99.4%), and indigo-to-cyan BarLabelsChart with
 * glowing latest month bar. Dual-mode, 360px-safe, reduced-motion aware.
 */
export function TrustCareBento({
  initialCareCount = CARE_INITIAL_COUNT,
}: TrustCareBentoProps) {
  const { isLight } = useTheme();
  const reduced = useReducedMotion() === true;

  const [fillPercent, setFillPercent] = useState<number>(CARE_HEART_FILL_LEVELS[0]);
  const [fillCycleIdx, setFillCycleIdx] = useState<number>(0);
  const [careCount, setCareCount] = useState<number>(initialCareCount);

  const roseTextHex = isLight ? "#E11D48" : "#FB7185";
  const emeraldTextHex = isLight ? "#059669" : "#10B981";
  const indigoHex = isLight ? "#4F46E5" : "#818CF8";
  const cyanHex = "#0EA5E9";
  const emeraldHex = "#10B981";
  const inkHex = isLight ? "#0F172A" : "#F1F5F9";

  const chartData = useMemo(
    () =>
      MONTHLY_SMILES_DATA.map((item) => ({
        label: item.month,
        value: item.value,
      })),
    [],
  );

  const handleHeartFillChange = useCallback((nextPercent: number, nextIndex: number) => {
    setFillPercent(nextPercent);
    setFillCycleIdx(nextIndex);
    setCareCount((prev) => prev + 1);
  }, []);

  const cardTransition = reduced ? INSTANT : SPRING.entrance;

  return (
    <section
      id="care"
      aria-labelledby="heading-care"
      className="scroll-mt-32 xl:scroll-mt-24"
    >
      <motion.div
        initial={reduced ? false : { opacity: 1, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: "some" }}
        transition={cardTransition}
        className="flex flex-col gap-5 sm:gap-6"
      >
        {/* Section Header */}
        <div className="flex flex-col gap-3 px-0.5 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-3">
            <div
              className="inline-flex w-fit max-w-full items-center gap-2 rounded-2xl px-3.5 py-1.5 sm:rounded-full"
              style={{
                background: isLight
                  ? "linear-gradient(135deg, rgba(255,228,230,0.72) 0%, rgba(209,250,229,0.72) 100%)"
                  : "linear-gradient(135deg, rgba(244,63,94,0.16) 0%, rgba(16,185,129,0.14) 100%)",
                boxShadow: "inset 0 1px 0 rgba(255,255,255,0.45)",
              }}
            >
              <ShieldCheck
                size={14}
                strokeWidth={2.2}
                className="shrink-0"
                style={{ color: emeraldTextHex }}
                aria-hidden="true"
              />
              <span
                className="font-mono text-[10px] font-semibold uppercase tracking-[0.06em] sm:text-[11px] sm:tracking-[0.09em]"
                style={{ color: "var(--text-primary)" }}
              >
                {CARE_EYEBROW}
              </span>
            </div>

            <h2
              id="heading-care"
              className="text-[24px] font-bold leading-[1.15] tracking-[-0.025em] sm:text-[32px] xl:text-[36px]"
              style={{ color: "var(--text-primary)" }}
            >
              Clinical Precision.{" "}
              <span className="text-gradient-brand">Human-First Care.</span>
            </h2>
          </div>

          {/* Subtle Post-Op Care Guide link to the tri-lingual /care page */}
          <Link
            href="/care"
            className="spatial-focus inline-flex min-h-11 w-fit items-center gap-1.5 rounded-full px-3.5 py-2 text-[11px] font-bold sm:px-4 sm:text-[12px]"
            style={{
              backgroundColor: "var(--surface-inset-bg)",
              borderTop: "1px solid var(--surface-hairline)",
              color: "var(--text-secondary)",
            }}
          >
            <HeartPulse size={13} strokeWidth={2.2} aria-hidden="true" />
            <span>Post-Op Care Guide</span>
            <span
              aria-hidden="true"
              style={{ color: "var(--text-tertiary)" }}
            >
              (EN / MR / HI)
            </span>
          </Link>
        </div>

        {/* 12-Column Responsive Bento Grid */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-5">
          {/* Card 1: Realistic 3D Pre-Filled LiquidHeart (lg:col-span-5) */}
          <motion.article
            initial={reduced ? false : { opacity: 1, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: "some" }}
            transition={reduced ? INSTANT : { ...SPRING.entrance, delay: 0.04 }}
            className="glass-1 relative flex flex-col justify-between gap-5 overflow-hidden rounded-[22px] p-4 sm:p-6 lg:col-span-5"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full blur-3xl"
              style={{ background: "rgba(244, 63, 94, 0.16)" }}
            />

            <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
              <div>
                <p
                  className="font-mono text-[10px] font-bold uppercase tracking-[0.14em]"
                  style={{ color: roseTextHex }}
                >
                  Interactive Care Meter
                </p>
                <h3
                  className="mt-1 text-lg font-bold tracking-[-0.02em]"
                  style={{ color: "var(--text-primary)" }}
                >
                  Patient Care Score
                </h3>
              </div>

              <span
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[11px] font-bold tabular-nums text-white"
                style={{
                  background: "var(--grad-rose)",
                  boxShadow: "0 8px 20px -6px rgba(244, 63, 94, 0.55)",
                }}
                aria-live="polite"
              >
                <Sparkles size={12} strokeWidth={2.2} aria-hidden="true" />
                {fillPercent === 100 ? "100% Full" : `${fillPercent}% Filled`}
              </span>
            </div>

            {/* Borderless Tonal Studio Showcase for 3D LiquidHeart */}
            <div
              className="relative z-10 flex flex-col items-center justify-center gap-3 overflow-hidden rounded-[20px] px-4 pb-5 pt-4"
              style={{
                background: isLight
                  ? "radial-gradient(75% 70% at 50% 42%, rgba(255,228,230,0.68) 0%, rgba(248,250,252,0.88) 68%, rgba(241,245,249,0.78) 100%)"
                  : "radial-gradient(75% 70% at 50% 42%, rgba(159,18,57,0.28) 0%, rgba(15,23,42,0.82) 70%, rgba(6,11,20,0.92) 100%)",
                boxShadow: isLight
                  ? "0 14px 36px -14px rgba(244,63,94,0.22), inset 0 1px 0 rgba(255,255,255,0.95)"
                  : "0 16px 40px -14px rgba(244,63,94,0.28), inset 0 1px 0 rgba(255,255,255,0.08)",
              }}
            >
              <div className="flex items-center justify-center">
                <LiquidHeart
                  size={196}
                  stages={CARE_HEART_STAGES}
                  fillLevels={CARE_HEART_FILL_LEVELS}
                  accent="#F43F5E"
                  onFillChange={handleHeartFillChange}
                  className="spatial-focus rounded-2xl"
                />
              </div>

              <p
                className="max-w-[30ch] text-center text-xs font-medium leading-relaxed sm:text-[13px]"
                style={{ color: "var(--text-secondary)" }}
              >
                Tap the heart to slosh through 68%, 84%, 100%, and 38%
              </p>

              {/* Smooth GPU-scaled fill level bar */}
              <div
                className="relative h-2 w-44 overflow-hidden rounded-full"
                style={{ backgroundColor: "rgba(244, 63, 94, 0.14)" }}
                aria-label={`Fill level ${fillPercent} percent (step ${fillCycleIdx + 1} of ${CARE_HEART_STAGES})`}
              >
                <motion.div
                  className="h-full w-full origin-left rounded-full"
                  style={{
                    background: "var(--grad-rose)",
                    boxShadow: "0 0 12px rgba(244, 63, 94, 0.5)",
                  }}
                  animate={{ scaleX: fillPercent / 100 }}
                  transition={reduced ? INSTANT : SPRING.needle}
                />
              </div>

              {/* Live Odometer Appreciation Counter */}
              <div
                className="glass-2 mt-1 inline-flex flex-wrap items-center justify-center gap-2 rounded-full px-4 py-1.5"
                aria-live="polite"
              >
                <Heart
                  size={15}
                  strokeWidth={2.2}
                  fill="#F43F5E"
                  style={{ color: "#F43F5E" }}
                  aria-hidden="true"
                />
                <OdometerNumber
                  value={careCount}
                  size={30}
                  accent={roseTextHex}
                  gradient="linear-gradient(135deg, #F43F5E 0%, #F97316 100%)"
                  thousandsSeparator
                  className="font-bold"
                />
                <span
                  className="text-[11px] font-semibold"
                  style={{ color: "var(--text-secondary)" }}
                >
                  patient appreciations
                </span>
              </div>
            </div>

            {/* 3 Clean Hygiene & Post-Op Micro-Pills */}
            <ul
              className="relative z-10 flex flex-wrap gap-2"
              aria-label="Clinical care commitments"
            >
              {CARE_TRUST_PILLS.map((pill, idx) => {
                const Icon = TRUST_PILL_ICONS[idx];
                const pillStyle =
                  idx === 0
                    ? { bg: "var(--cat-rest-bg)", fg: "var(--cat-rest-text)" }
                    : idx === 1
                      ? { bg: "var(--cat-diag-bg)", fg: "var(--cat-diag-text)" }
                      : { bg: "var(--cat-imp-bg)", fg: "var(--cat-imp-text)" };
                return (
                  <li
                    key={pill}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 py-1.5 text-[11px] font-semibold sm:text-xs"
                    style={{
                      backgroundColor: pillStyle.bg,
                      color: pillStyle.fg,
                    }}
                  >
                    <Icon size={13} strokeWidth={2.2} className="shrink-0" aria-hidden="true" />
                    <span className="whitespace-nowrap">{pill}</span>
                  </li>
                );
              })}
            </ul>
          </motion.article>

          {/* Card 2: Sterilization Index — Emerald to Cyan Ring (lg:col-span-3) */}
          <motion.article
            initial={reduced ? false : { opacity: 1, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: "some" }}
            transition={reduced ? INSTANT : { ...SPRING.entrance, delay: 0.1 }}
            className="glass-1 relative flex flex-col justify-between gap-5 overflow-hidden rounded-[22px] p-4 sm:p-5 lg:col-span-3 xl:p-6"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-12 -left-12 h-36 w-36 rounded-full blur-3xl"
              style={{ background: "rgba(16, 185, 129, 0.16)" }}
            />

            <div className="relative z-10">
              <div className="flex items-center justify-between gap-2">
                <p
                  className="font-mono text-[10px] font-bold uppercase tracking-[0.14em]"
                  style={{ color: emeraldTextHex }}
                >
                  Sterilization Index
                </p>
                <span
                  className="grid h-7 w-7 place-items-center rounded-xl"
                  style={{
                    backgroundColor: "var(--cat-rest-bg)",
                    color: emeraldTextHex,
                  }}
                >
                  <ShieldCheck size={15} strokeWidth={2.2} aria-hidden="true" />
                </span>
              </div>
              <h3
                className="mt-1 text-lg font-bold tracking-[-0.02em]"
                style={{ color: "var(--text-primary)" }}
              >
                Class-B Audit
              </h3>
            </div>

            <div className="relative z-10 flex flex-col items-center justify-center gap-3.5 py-2">
              <LiquidProgressRing
                value={CARE_STERILIZATION_INDEX}
                decimals={1}
                size={158}
                label="COMPLIANCE"
                accent={emeraldHex}
                secondaryAccent={cyanHex}
                valueColor={inkHex}
              />

              <span
                className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 font-mono text-[11px] font-bold tabular-nums text-white"
                style={{
                  background: "var(--grad-emerald)",
                  boxShadow: "0 8px 20px -6px rgba(16, 185, 129, 0.48)",
                }}
              >
                99.4% Tray Score
              </span>
            </div>

            <p
              className="relative z-10 text-center text-xs leading-relaxed sm:text-[13px] lg:text-left"
              style={{ color: "var(--text-secondary)" }}
            >
              European Class-B Sterilization Compliance across every instrument
              tray.
            </p>
          </motion.article>

          {/* Card 3: Monthly Smiles Restored — Indigo to Cyan + Glowing Latest (lg:col-span-4) */}
          <motion.article
            initial={reduced ? false : { opacity: 1, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: "some" }}
            transition={reduced ? INSTANT : { ...SPRING.entrance, delay: 0.16 }}
            className="glass-1 relative flex flex-col justify-between gap-5 overflow-hidden rounded-[22px] p-4 sm:p-5 lg:col-span-4 xl:p-6"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-12 -top-10 h-36 w-36 rounded-full blur-3xl"
              style={{ background: "rgba(79, 70, 229, 0.16)" }}
            />

            <div className="relative z-10 flex flex-wrap items-start justify-between gap-2">
              <div>
                <p
                  className="font-mono text-[10px] font-bold uppercase tracking-[0.14em]"
                  style={{ color: indigoHex }}
                >
                  Treatment Volume
                </p>
                <h3
                  className="mt-1 text-lg font-bold tracking-[-0.02em]"
                  style={{ color: "var(--text-primary)" }}
                >
                  Monthly Smiles Restored
                </h3>
              </div>

              <span
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[11px] font-bold tabular-nums"
                style={{
                  backgroundColor: "var(--queue-pill-bg)",
                  color: emeraldTextHex,
                }}
              >
                <TrendingUp size={12} strokeWidth={2.4} aria-hidden="true" />
                {CARE_YOY_LABEL}
              </span>
            </div>

            {/* Airy Borderless Gradient Bar Chart */}
            <div
              className="relative z-10 rounded-[18px] p-4"
              style={{
                background: isLight
                  ? "linear-gradient(180deg, rgba(238,242,255,0.55) 0%, rgba(240,249,255,0.5) 100%)"
                  : "linear-gradient(180deg, rgba(30,41,59,0.42) 0%, rgba(15,23,42,0.52) 100%)",
                boxShadow: "inset 0 1px 0 rgba(255,255,255,0.28)",
              }}
            >
              <BarLabelsChart
                data={chartData}
                height={170}
                accent={indigoHex}
                secondaryAccent={cyanHex}
                highlightLatest
                latestAccent={emeraldHex}
                latestSecondaryAccent="#06B6D4"
              />
              <div className="mt-2.5 flex items-center gap-2" aria-hidden="true">
                {MONTHLY_SMILES_DATA.map((point, idx) => {
                  const isLast = idx === MONTHLY_SMILES_DATA.length - 1;
                  return (
                    <span
                      key={point.month}
                      className="flex-1 text-center font-mono text-[10px] font-bold tracking-[0.06em]"
                      style={{
                        color: isLast ? emeraldTextHex : "var(--text-tertiary)",
                      }}
                    >
                      {point.month}
                    </span>
                  );
                })}
              </div>
            </div>

            <div className="relative z-10 flex items-center justify-between gap-2 pt-1">
              <span
                className="text-xs font-medium"
                style={{ color: "var(--text-secondary)" }}
              >
                6-month verified studio volume
              </span>
              <span className="text-gradient-indigo font-mono text-sm font-bold tabular-nums">
                {MONTHLY_SMILES_TOTAL.toLocaleString("en-US")} smiles
              </span>
            </div>
          </motion.article>
        </div>
      </motion.div>
    </section>
  );
}
