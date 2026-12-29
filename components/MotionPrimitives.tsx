"use client";

/**
 * MotionPrimitives — flagship Framer Motion micro-interaction & physics library
 * for the Spatial Medical Clinic design system.
 *
 * Every component uses real Framer Motion physics (springs, velocity, SVG
 * pathLength, layout, AnimatePresence) — no static-text fakes, no
 * opacity-only fallbacks. Every component honors `prefers-reduced-motion`
 * (static end states, no loops) and animates only GPU-friendly properties
 * (transform, opacity, pathLength).
 *
 * Rules: GEMINI.md. Tokens: docs/DESIGN_SYSTEM.md. Physics presets: lib/motion.
 */

import {
  animate,
  motion,
  AnimatePresence,
  useAnimationControls,
  useInView,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useSpring,
  useTransform,
  useVelocity,
} from "framer-motion";
import type { MotionValue } from "framer-motion";
import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { Minus, Plus, TrendingDown, type LucideIcon } from "lucide-react";
import {
  EASE,
  INSTANT,
  SPRING,
  clamp,
  formatNumber,
  smoothPath,
  wavePath,
} from "@/lib/motion";

/** Design-system multi-accent palette. */
export const ACCENTS = {
  cyan: "#0EA5E9",
  cyanBright: "#38BDF8",
  emerald: "#10B981",
  cobalt: "#2563EB",
  indigo: "#4F46E5",
  rose: "#F43F5E",
  coral: "#F97316",
  amber: "#F59E0B",
  teal: "#0D9488",
} as const;

/** Subscribe a MotionValue into React state so a live value can be rendered. */
function useMotionValueState<T>(mv: MotionValue<T>): T {
  const [v, setV] = useState<T>(mv.get());
  useMotionValueEvent(mv, "change", setV);
  return v;
}

/** Is the user requesting reduced motion? */
function useRM(): boolean {
  return useReducedMotion() === true;
}

/**
 * A "follow spring" pair: a plain source MotionValue plus a spring that
 * chases it. Drive physics with `source.set(v)`; under reduced motion,
 * `jump()` both so the value is instant.
 */
function useFollowSpring(initial: number, spring: { stiffness: number; damping: number; mass: number }) {
  const source = useMotionValue(initial);
  const springMV = useSpring(source, spring);
  return { source, spring: springMV };
}

/* ============================================================================
 * 1. OdometerNumber — mechanical vertical digit-roll cylinder
 * ========================================================================== */

/** One mechanical digit reel: a 0-9 strip that spring-rolls to `digit`. */
function DigitReel({
  digit,
  active,
  reduced,
  delay,
  height,
  font,
  gradient,
}: {
  digit: number;
  active: boolean;
  reduced: boolean;
  delay: number;
  height: number;
  font: number;
  gradient?: string;
}) {
  const { source, spring } = useFollowSpring(0, SPRING.odometer);
  const yMV = reduced ? source : spring;
  const prevActive = useRef(false);

  useEffect(() => {
    const t = active ? -digit * height : 0;
    const firstRoll = active && !prevActive.current;
    prevActive.current = active;
    if (reduced) {
      source.jump(t);
      spring.jump(t);
      return;
    }
    // Stagger the first roll so reels cascade; later value changes roll now.
    if (firstRoll && delay > 0) {
      const id = window.setTimeout(() => source.set(t), delay * 1000);
      return () => window.clearTimeout(id);
    }
    source.set(t);
  }, [digit, active, reduced, delay, source, spring, height]);

  const textStyle = gradient
    ? {
        height,
        backgroundImage: gradient,
        WebkitBackgroundClip: "text",
        backgroundClip: "text",
        color: "transparent",
      }
    : { height };

  return (
    <div
      className="relative overflow-hidden text-center font-mono tabular-nums leading-none"
      style={{ height, width: font * 0.64, fontSize: font }}
    >
      <motion.div className="flex flex-col" style={{ y: yMV }}>
        {Array.from({ length: 10 }, (_, i) => (
          <div key={i} style={textStyle}>
            {i}
          </div>
        ))}
      </motion.div>
    </div>
  );
}

/**
 * Rolling odometer. Each digit is an independent vertical cylinder that
 * spring-rolls to its new value whenever `value` changes or when the
 * component enters the viewport. `decimals` enables fixed-point rollouts.
 */
export function OdometerNumber({
  value,
  decimals = 0,
  size = 44,
  accent = ACCENTS.cyan,
  gradient,
  prefix,
  suffix,
  thousandsSeparator = false,
  className,
}: {
  /** Numeric target rendered by the rolling reels. */
  value: number;
  /** Decimal precision for fixed-point readouts. */
  decimals?: number;
  /** Reel height in CSS pixels. */
  size?: number;
  /** Solid fallback color for digits and affixes. */
  accent?: string;
  /** Optional CSS linear-gradient applied cleanly to each digit and affix. */
  gradient?: string;
  /** Optional prefix glyph (e.g. currency symbol). */
  prefix?: string;
  /** Optional suffix glyph (e.g. "+", "/ mo"). */
  suffix?: string;
  /** Insert thousands-group commas between integer digit reels when true. */
  thousandsSeparator?: boolean;
  className?: string;
}) {
  const reduced = useRM();
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: "some" });
  const height = size;
  const font = Math.round(size * 0.62);

  const sign = value < 0 ? "-" : "";
  const [intStr, fracStr] = Math.abs(value).toFixed(decimals).split(".");
  const intDigits = intStr.split("").map(Number);
  const fracDigits = fracStr ? fracStr.split("").map(Number) : [];

  const affixGradientStyle = gradient
    ? {
        backgroundImage: gradient,
        WebkitBackgroundClip: "text",
        backgroundClip: "text",
        color: "transparent",
      }
    : {};

  const renderReel = (digit: number, key: string, delay: number) => (
    <motion.span
      key={key}
      className="inline-flex"
      initial={reduced ? false : { opacity: 1, y: 10 }}
      animate={inView || reduced ? { opacity: 1, y: 0 } : { opacity: 1, y: 10 }}
      transition={reduced ? INSTANT : { ...SPRING.entrance, delay }}
    >
      <DigitReel
        digit={digit}
        active={inView || reduced}
        reduced={reduced}
        delay={delay}
        height={height}
        font={font}
        gradient={gradient}
      />
    </motion.span>
  );

  return (
    <span
      ref={ref}
      className={("inline-flex items-center justify-center " + (className ?? "")).trim()}
      style={{ color: accent, height }}
    >
      {prefix ? (
        <span style={{ fontSize: font * 0.7, ...affixGradientStyle }}>{prefix}</span>
      ) : null}
      {sign ? (
        <span style={{ fontSize: font * 0.7, width: font * 0.5, ...affixGradientStyle }}>
          {sign}
        </span>
      ) : null}
      <span className="inline-flex" style={{ height }}>
        {intDigits.map((d, i) => {
          const showComma =
            thousandsSeparator && i > 0 && (intDigits.length - i) % 3 === 0;
          return (
            <span key={`ig${i}`} className="inline-flex items-center">
              {showComma ? (
                <span
                  className="inline-flex items-center justify-center font-mono leading-none"
                  style={{ height, fontSize: font, width: font * 0.34, ...affixGradientStyle }}
                >
                  ,
                </span>
              ) : null}
              {renderReel(d, `i${i}`, i * 0.05)}
            </span>
          );
        })}
        {fracDigits.length ? (
          <span style={{ height, fontSize: font, ...affixGradientStyle }}>.</span>
        ) : null}
        {fracDigits.map((d, i) => renderReel(d, `f${i}`, 0.35 + i * 0.05))}
      </span>
      {suffix ? (
        <span style={{ fontSize: font * 0.7, ...affixGradientStyle }}>{suffix}</span>
      ) : null}
    </span>
  );
}

/* ============================================================================
 * 2. PriceDropTag (+ DeltaBadge)
 * ========================================================================== */

/** A percentage pill (e.g. "-22%") that spring-pops into view. */
export function DeltaBadge({
  delta,
  accent = ACCENTS.rose,
  gradient,
  animate = true,
  reduced = false,
  visible = true,
}: {
  /** Positive savings percentage displayed as "-N%". */
  delta: number;
  /** Solid fallback color when no gradient is specified. */
  accent?: string;
  /** Optional rich linear-gradient background (renders white text). */
  gradient?: string;
  animate?: boolean;
  reduced?: boolean;
  /** DCI opt-in: hide the percentage savings pill entirely when false. */
  visible?: boolean;
}) {
  if (!visible) return null;

  return (
    <motion.span
      initial={animate ? { scale: 0, opacity: 0 } : false}
      animate={{ scale: 1, opacity: 1 }}
      transition={reduced ? INSTANT : SPRING.pop}
      className="badge-brand inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-xs font-bold tabular-nums"
      style={
        gradient
          ? {
              color: "#FFFFFF",
              background: gradient,
              boxShadow: "0 6px 16px -4px rgba(244, 63, 94, 0.55)",
              textShadow: "0 1px 1px rgba(0, 0, 0, 0.14)",
            }
          : {
              color: accent,
              backgroundColor: `${accent}1f`,
              boxShadow: "inset 0 1px 0 rgba(255,255,255,0.2)",
            }
      }
    >
      <TrendingDown size={13} strokeWidth={2.5} />
      {`-${delta}%`}
    </motion.span>
  );
}

/**
 * A discount tag: the original price with a sweeping strikethrough, a
 * spring-popped discounted price, and a DeltaBadge. Animates once when the
 * tag enters the viewport.
 */
export function PriceDropTag({
  original,
  discounted,
  currency = "$",
  decimals = 0,
  accent = ACCENTS.cyan,
  deltaAccent = ACCENTS.rose,
  deltaGradient = "linear-gradient(135deg, #F43F5E 0%, #FB7185 52%, #F97316 100%)",
  showGlow = true,
  showSavingsBadge = true,
  className,
}: {
  /** Pre-discount price. */
  original: number;
  /** Final discounted price. */
  discounted: number;
  currency?: string;
  decimals?: number;
  accent?: string;
  /** Accent hex used for the sweeping strikethrough and DeltaBadge fallback. */
  deltaAccent?: string;
  /** Optional vibrant gradient applied to the DeltaBadge savings pill. */
  deltaGradient?: string;
  /** Enable ambient text glow on the discounted price (disable on light surfaces). */
  showGlow?: boolean;
  /** DCI opt-in: hide the "-N%" savings pill when false (price math is kept). */
  showSavingsBadge?: boolean;
  className?: string;
}) {
  const reduced = useRM();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: "some" });
  const delta = original > 0 ? Math.round((1 - discounted / original) * 100) : 0;

  const fmt = (n: number) =>
    `${currency}${n.toLocaleString("en-US", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    })}`;

  return (
    <div
      ref={ref}
      className={"relative rounded-2xl px-4 py-3 " + (className ?? "")}
      style={{
        backgroundColor: "var(--glass-2-bg, rgba(255,255,255,0.06))",
        borderTop: "1px solid var(--glass-2-spec, rgba(255,255,255,0.18))",
        boxShadow:
          "0 10px 28px -12px rgba(244, 63, 94, 0.2), inset 0 1px 0 rgba(255,255,255,0.18)",
        backdropFilter: "var(--glass-1-blur, blur(24px))",
        WebkitBackdropFilter: "var(--glass-1-blur, blur(24px))",
      }}
    >
      <div className="flex items-center gap-2">
        <span
          className="relative inline-flex items-center font-mono text-sm tabular-nums"
          style={{ color: "var(--text-secondary, #94a3b8)" }}
        >
          {fmt(original)}
          {/* sweeping strikethrough line (transform-only) */}
          <motion.span
            className="absolute left-0 right-0 top-1/2 h-[1.8px] origin-left rounded-full"
            style={{ backgroundColor: deltaAccent }}
            initial={reduced ? { scaleX: 1 } : { scaleX: 0 }}
            animate={{ scaleX: inView || reduced ? 1 : 0 }}
            transition={reduced ? INSTANT : { duration: 0.5, ease: EASE, delay: 0.2 }}
          />
        </span>
        <DeltaBadge
          delta={delta}
          accent={deltaAccent}
          gradient={deltaGradient}
          animate={!reduced && inView}
          reduced={reduced}
          visible={showSavingsBadge}
        />
      </div>
      <motion.div
        className="mt-1 font-mono text-2xl font-bold tabular-nums sm:text-3xl"
        style={{
          color: accent,
          textShadow: showGlow ? `0 0 18px ${accent}55` : "none",
        }}
        initial={reduced ? false : { scale: 0.92, opacity: 1 }}
        animate={{
          scale: inView || reduced ? 1 : 0.92,
          opacity: 1,
        }}
        transition={reduced ? INSTANT : { ...SPRING.pop, delay: 0.3 }}
      >
        {fmt(discounted)}
      </motion.div>
    </div>
  );
}

/* ============================================================================
 * 3a. TactileGauge — semicircular spring-sweep needle gauge
 * ========================================================================== */

/**
 * A semicircular SVG gauge with a spring-driven needle. `value` is 0-100.
 * The colored arc fills via SVG pathLength and the needle sweeps on a
 * weighty spring. Reduced motion snaps both to their end states.
 */
export function TactileGauge({
  value,
  label,
  size = 220,
  accent = ACCENTS.emerald,
  secondaryAccent = ACCENTS.cyan,
}: {
  /** Gauge reading in [0, 100]. */
  value: number;
  /** Optional uppercase label shown under the readout. */
  label?: string;
  /** Rendered width in CSS pixels. */
  size?: number;
  /** Start hex color of the arc gradient. */
  accent?: string;
  /** End hex color of the arc gradient. */
  secondaryAccent?: string;
}) {
  const reduced = useRM();
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const vbW = 100;
  const vbH = 62;
  const cx = 50;
  const cy = 55;
  const r = 45;

  // Pivot, in css px of the rendered container (viewBox maps 1:1 to the box).
  const pivotX = (cx / vbW) * size;
  const pivotY = (cy / vbH) * (size * 0.62);
  const needleH = size * 0.4;

  const clampV = (v: number) => clamp(v, 0, 100);
  const { source: angleSrc, spring: angle } = useFollowSpring(-90, SPRING.needle);
  const { source: fillSrc, spring: fill } = useFollowSpring(0, SPRING.needle);

  useEffect(() => {
    const deg = (clampV(value) / 100) * 180 - 90;
    const p = clampV(value) / 100;
    if (reduced) {
      angleSrc.jump(deg);
      angle.jump(deg);
      fillSrc.jump(p);
      fill.jump(p);
      return;
    }
    angleSrc.set(deg);
    fillSrc.set(p);
  }, [value, reduced, angleSrc, angle, fillSrc, fill]);

  const ticks = Array.from({ length: 11 }, (_, i) => {
    const f = i / 10;
    const ang = Math.PI * (1 - f); // f=0 -> PI (left end), f=1 -> 0 (right end)
    const major = i % 5 === 0;
    const rIn = major ? r - 9 : r - 5;
    return {
      x1: cx + r * Math.cos(ang),
      y1: cy - r * Math.sin(ang),
      x2: cx + rIn * Math.cos(ang),
      y2: cy - rIn * Math.sin(ang),
      major,
      key: i,
    };
  });

  const arcPath = `M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`;

  return (
    <div className="relative" style={{ width: size, height: size * 0.62 }}>
      <svg width="100%" height="100%" viewBox={`0 0 ${vbW} ${vbH}`} className="overflow-visible">
        <defs>
          <linearGradient id={`gauge-${uid}`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={accent} />
            <stop offset="100%" stopColor={secondaryAccent} />
          </linearGradient>
        </defs>
        <path
          d={arcPath}
          fill="none"
          stroke="var(--gauge-track, rgba(255,255,255,0.10))"
          strokeWidth={7}
          strokeLinecap="round"
        />
        {/* progress fill via pathLength */}
        <motion.path
          d={arcPath}
          fill="none"
          stroke={`url(#gauge-${uid})`}
          strokeWidth={7}
          strokeLinecap="round"
          style={{ pathLength: fill, filter: `drop-shadow(0 0 6px ${accent}55)` }}
        />
        {ticks.map((t) => (
          <line
            key={t.key}
            x1={t.x1}
            y1={t.y1}
            x2={t.x2}
            y2={t.y2}
            stroke={
              t.major
                ? "var(--gauge-tick-major, rgba(241,245,249,0.7))"
                : "var(--gauge-tick-minor, rgba(148,163,184,0.35))"
            }
            strokeWidth={t.major ? 1.4 : 0.8}
            strokeLinecap="round"
          />
        ))}
      </svg>

      {/* HTML needle: reliable pivot rotation around the gauge center */}
      <div className="absolute" style={{ left: pivotX, top: pivotY, width: 0, height: 0 }}>
        <motion.div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            width: size * 0.045,
            height: needleH,
            marginLeft: -(size * 0.045) / 2,
            marginTop: -needleH,
            transformOrigin: "50% 100%",
            rotate: angle,
          }}
        >
          <div
            className="h-full w-full rounded-full"
            style={{
              background: `linear-gradient(to top, ${accent}, ${secondaryAccent}44)`,
              boxShadow: `0 0 10px ${accent}66`,
            }}
          />
        </motion.div>
        {/* hub */}
        <div
          className="absolute rounded-full"
          style={{
            left: -(size * 0.05),
            top: -(size * 0.05),
            width: size * 0.1,
            height: size * 0.1,
            background: "var(--gauge-hub-bg, rgba(255,255,255,0.9))",
            boxShadow: `0 0 12px ${accent}88, inset 0 0 0 2px ${accent}`,
          }}
        />
      </div>

      {/* readout */}
      <div className="absolute flex flex-col items-center" style={{ left: 0, right: 0, top: size * 0.34 }}>
        <span
          className="font-mono font-bold tabular-nums leading-none"
          style={{ color: accent, fontSize: size * 0.2 }}
        >
          {Math.round(clampV(value))}
        </span>
        {label ? (
          <span
            className="mt-1 uppercase tracking-[0.2em]"
            style={{ fontSize: size * 0.06, color: "var(--text-secondary)" }}
          >
            {label}
          </span>
        ) : null}
      </div>
    </div>
  );
}

/* ============================================================================
 * Shared: dual sine-wave liquid surface
 * ========================================================================== */

/** Two out-of-phase sine waves scrolling horizontally for a liquid shimmer. */
function LiquidWaves({
  width,
  bottom,
  amplitude,
  wavelength,
  fillId,
  backFillId,
  backOffsetY = 0,
  reduced,
}: {
  width: number;
  bottom: number;
  amplitude: number;
  wavelength: number;
  fillId: string;
  backFillId?: string;
  backOffsetY?: number;
  reduced: boolean;
}) {
  // Draw one full wavelength to the left of the surface so a rightward
  // translation never uncovers the left edge. The path loops seamlessly.
  const back = wavePath(-wavelength, width, amplitude * 1.25, wavelength, 0, bottom);
  const front = wavePath(-wavelength, width, amplitude, wavelength, 2.1, bottom);
  const loop = (dur: number) =>
    reduced ? { duration: dur } : { repeat: Infinity, duration: dur, ease: "linear" as const };
  return (
    <g>
      <motion.path
        d={back}
        fill={`url(#${backFillId ?? fillId})`}
        opacity={backFillId ? 0.82 : 0.52}
        transform={backOffsetY !== 0 ? `translate(0 ${backOffsetY})` : undefined}
        animate={reduced ? {} : { x: [0, wavelength] }}
        transition={loop(5.6)}
      />
      <motion.path
        d={front}
        fill={`url(#${fillId})`}
        animate={reduced ? {} : { x: [0, wavelength] }}
        transition={loop(3.8)}
      />
    </g>
  );
}

/* ============================================================================
 * 3b. LiquidProgressRing — circular ring with liquid-fill wave shimmer
 * ========================================================================== */

// Liquid ring geometry (viewBox 0..100). Module-level so effect dependency
// arrays stay static.
const RING_R = 42; // outer ring radius
const RING_INNER = 34; // clip radius for the liquid
const RING_TOP_OUT = 50 - RING_R; // 8
const RING_BOT_OUT = 50 + RING_R; // 92
const RING_LIQ_TOP = 50 - RING_INNER; // 16
const RING_LIQ_BOT = 50 + RING_INNER; // 84
const RING_WL = 13; // wave wavelength, viewBox units

/**
 * A circular progress ring whose interior fills with a sloshing liquid
 * surface. `value` is 0-100: the ring fills via SVG pathLength, the liquid
 * level rises on a spring, and the dual wave surface shimmers (shimmer is
 * frozen under reduced motion).
 */
export function LiquidProgressRing({
  value,
  size = 160,
  label,
  accent = ACCENTS.emerald,
  secondaryAccent = ACCENTS.cyan,
  decimals = 0,
  valueColor = "var(--text-primary, #F1F5F9)",
}: {
  /** Progress percentage in [0, 100]. */
  value: number;
  /** Rendered ring diameter in CSS pixels. */
  size?: number;
  /** Optional uppercase caption rendered under the percentage readout. */
  label?: string;
  /** Primary accent hex color for the liquid gradient and ring stroke start. */
  accent?: string;
  /** Secondary accent hex color for the vibrant emerald-to-cyan stroke/wave end. */
  secondaryAccent?: string;
  /** Number of decimal places shown in the center readout (default 0). */
  decimals?: number;
  /** Text color for the center numeric readout (CSS color or variable). */
  valueColor?: string;
}) {
  const reduced = useRM();
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const clampV = (v: number) => clamp(v, 0, 100);
  const clampedValue = clampV(value);
  const formattedValue =
    decimals > 0 ? clampedValue.toFixed(decimals) : String(Math.round(clampedValue));
  const valueFontSize = decimals > 0 ? size * 0.165 : size * 0.22;
  const suffixFontSize = decimals > 0 ? size * 0.092 : size * 0.11;

  const ringPath = `M 50 ${RING_TOP_OUT} A ${RING_R} ${RING_R} 0 1 1 50 ${RING_BOT_OUT} A ${RING_R} ${RING_R} 0 1 1 50 ${RING_TOP_OUT}`;

  const { source: fillSrc, spring: ringFill } = useFollowSpring(0, SPRING.needle);
  const { source: levelSrc, spring: level } = useFollowSpring(RING_LIQ_BOT, SPRING.needle);

  useEffect(() => {
    const p = clamp(value, 0, 100) / 100;
    const y = RING_LIQ_BOT - p * (RING_LIQ_BOT - RING_LIQ_TOP);
    if (reduced) {
      fillSrc.jump(p);
      ringFill.jump(p);
      levelSrc.jump(y);
      level.jump(y);
      return;
    }
    fillSrc.set(p);
    levelSrc.set(y);
  }, [value, reduced, fillSrc, ringFill, levelSrc, level]);

  const gradId = `liquid-${uid}`;
  const strokeGradId = `liquid-stroke-${uid}`;

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox="0 0 100 100" className="overflow-visible">
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={secondaryAccent} stopOpacity="0.48" />
            <stop offset="55%" stopColor={accent} stopOpacity="0.34" />
            <stop offset="100%" stopColor={accent} stopOpacity="0.16" />
          </linearGradient>
          <linearGradient id={strokeGradId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={accent} />
            <stop offset="100%" stopColor={secondaryAccent} />
          </linearGradient>
          <clipPath id={`${gradId}-clip`}>
            <circle cx="50" cy="50" r={RING_INNER} />
          </clipPath>
        </defs>

        {/* Subtle inner glass vessel tint */}
        <circle cx="50" cy="50" r={RING_INNER} fill={accent} fillOpacity="0.06" />

        {/* liquid, clipped to the inner circle */}
        <g clipPath={`url(#${gradId}-clip)`}>
          <motion.g style={{ y: level }}>
            <LiquidWaves
              width={90}
              bottom={200}
              amplitude={2.2}
              wavelength={RING_WL}
              fillId={gradId}
              reduced={reduced}
            />
          </motion.g>
        </g>

        {/* ring track + vibrant emerald-to-cyan progress */}
        <path
          d={ringPath}
          fill="none"
          stroke="var(--gauge-track, rgba(255,255,255,0.10))"
          strokeWidth={7.5}
        />
        <motion.path
          d={ringPath}
          fill="none"
          stroke={`url(#${strokeGradId})`}
          strokeWidth={7.5}
          strokeLinecap="round"
          style={{ pathLength: ringFill, filter: `drop-shadow(0 0 6px ${accent}55)` }}
        />
      </svg>

      <div className="absolute inset-0 grid place-items-center">
        <div className="flex flex-col items-center">
          <span
            className="font-mono font-bold tabular-nums leading-none"
            style={{ color: valueColor, fontSize: valueFontSize }}
          >
            {formattedValue}
            <span style={{ fontSize: suffixFontSize, color: accent }}>%</span>
          </span>
          {label ? (
            <span
              className="mt-1 font-semibold uppercase tracking-[0.16em]"
              style={{
                fontSize: Math.max(8, size * 0.058),
                color: "var(--text-secondary)",
              }}
            >
              {label}
            </span>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 4a. MiniSparkline — animated SVG path with pulsing live endpoint
 * ========================================================================== */

/**
 * A smooth animated sparkline. The path draws in via pathLength when it
 * enters the viewport; the last point carries a pulsing "live" dot.
 * `data` is a numeric series (length >= 2).
 */
export function MiniSparkline({
  data,
  width = 260,
  height = 90,
  accent = ACCENTS.emerald,
  secondaryAccent = ACCENTS.cyan,
  fill = true,
}: {
  /** Numeric series (length >= 2). */
  data: number[];
  /** SVG viewBox width. */
  width?: number;
  /** SVG viewBox height. */
  height?: number;
  /** Primary stroke and gradient start hex. */
  accent?: string;
  /** Secondary stroke and gradient end hex. */
  secondaryAccent?: string;
  /** Render translucent area fill beneath the curve when true. */
  fill?: boolean;
}) {
  const reduced = useRM();
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const ref = useRef<SVGSVGElement>(null);
  const inView = useInView(ref, { once: true, amount: "some" });

  const pad = 8;
  const n = data.length;
  const min = Math.min(...data);
  const max = Math.max(...data);
  const span = max - min || 1;
  const points = data.map((v, i) => {
    const x = pad + (i / (n - 1 || 1)) * (width - pad * 2);
    const y = height - pad - ((v - min) / span) * (height - pad * 2);
    return [x, y] as [number, number];
  });
  const line = smoothPath(points);
  const last = points[points.length - 1] ?? [width - pad, height - pad];
  const first = points[0] ?? [pad, height - pad];
  const area = `${line} L ${last[0].toFixed(2)} ${height - pad} L ${first[0].toFixed(2)} ${height - pad} Z`;
  const gradId = `spark-${uid}`;
  const lineGradId = `spark-line-${uid}`;

  return (
    <svg
      ref={ref}
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      className="overflow-visible"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={accent} stopOpacity="0.38" />
          <stop offset="60%" stopColor={secondaryAccent} stopOpacity="0.14" />
          <stop offset="100%" stopColor={secondaryAccent} stopOpacity="0" />
        </linearGradient>
        <linearGradient id={lineGradId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={secondaryAccent} />
          <stop offset="100%" stopColor={accent} />
        </linearGradient>
      </defs>

      {fill ? (
        <motion.path
          d={area}
          fill={`url(#${gradId})`}
          initial={reduced ? false : { opacity: 0 }}
          animate={{ opacity: inView || reduced ? 1 : 0 }}
          transition={reduced ? INSTANT : { duration: 0.9, ease: EASE, delay: 0.35 }}
        />
      ) : null}

      <motion.path
        d={line}
        fill="none"
        stroke={`url(#${lineGradId})`}
        strokeWidth={2.75}
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={reduced ? false : { pathLength: 0 }}
        animate={{ pathLength: inView || reduced ? 1 : 0 }}
        transition={reduced ? INSTANT : { duration: 1.1, ease: EASE }}
      />

      {/* live endpoint: solid dot + pulsing ring (transform/opacity only) */}
      <motion.circle
        cx={last[0]}
        cy={last[1]}
        r={3.5}
        fill={accent}
        style={{ transformBox: "fill-box", transformOrigin: "center" }}
        initial={reduced ? false : { scale: 0 }}
        animate={{ scale: inView || reduced ? 1 : 0 }}
        transition={reduced ? INSTANT : SPRING.pop}
      />
      <motion.circle
        cx={last[0]}
        cy={last[1]}
        r={3.5}
        fill="none"
        stroke={accent}
        strokeWidth={1.5}
        style={{ transformBox: "fill-box", transformOrigin: "center" }}
        animate={reduced ? { opacity: 0.7 } : { scale: [1, 2.4], opacity: [0.7, 0] }}
        transition={reduced ? INSTANT : { duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
      />
    </svg>
  );
}

/* ============================================================================
 * 4b. BarLabelsChart — staggered vertical bars with numeric labels
 * ========================================================================== */

function Bar({
  value,
  max,
  height,
  accent,
  topAccent,
  labelColor,
  isHighlighted,
  reduced,
  delay,
}: {
  value: number;
  max: number;
  height: number;
  accent: string;
  topAccent: string;
  labelColor: string;
  isHighlighted: boolean;
  reduced: boolean;
  delay: number;
}) {
  const LABEL = 24;
  const maxH = height - LABEL;
  const barPx = max > 0 ? (clamp(value, 0, max) / max) * maxH : 0;

  const { source: fillSrc, spring: fillScale } = useFollowSpring(0, SPRING.entrance);
  const { source: labelSrc, spring: labelY } = useFollowSpring(maxH, SPRING.entrance);

  useEffect(() => {
    const fillTarget = value / (max || 1);
    const labelTarget = maxH - barPx;
    if (reduced) {
      fillSrc.jump(fillTarget);
      fillScale.jump(fillTarget);
      labelSrc.jump(labelTarget);
      labelY.jump(labelTarget);
      return;
    }
    // Stagger the spring release so bars pop up in sequence.
    const id = window.setTimeout(
      () => {
        fillSrc.set(fillTarget);
        labelSrc.set(labelTarget);
      },
      delay * 1000,
    );
    return () => window.clearTimeout(id);
  }, [value, max, barPx, reduced, delay, fillSrc, fillScale, labelSrc, labelY, maxH]);

  return (
    <div className="relative flex-1" style={{ height }}>
      {/* label riding the bar top */}
      <motion.span
        className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap font-mono text-[11px] font-bold tabular-nums"
        style={{ top: 0, y: labelY, color: labelColor }}
      >
        {formatNumber(value)}
      </motion.span>
      {/* airy borderless tonal track */}
      <div
        className="absolute inset-x-0 overflow-hidden rounded-t-xl"
        style={{
          top: LABEL,
          height: maxH,
          backgroundColor: "rgba(148, 163, 184, 0.1)",
        }}
      >
        <motion.div
          className="absolute inset-x-0 bottom-0 rounded-t-xl"
          style={{
            height: maxH,
            scaleY: fillScale,
            transformOrigin: "bottom",
            background: `linear-gradient(to top, ${accent} 0%, ${topAccent} 100%)`,
            boxShadow: isHighlighted
              ? `0 -6px 20px -2px ${accent}77, inset 0 1px 0 rgba(255,255,255,0.45)`
              : `inset 0 1px 0 rgba(255,255,255,0.28)`,
          }}
        />
      </div>
    </div>
  );
}

/**
 * A vertical bar chart with staggered spring growth, rich vertical gradients,
 * optional latest-month highlight glow, and numeric labels riding each bar top.
 */
export function BarLabelsChart({
  data,
  height = 150,
  accent = ACCENTS.indigo,
  secondaryAccent = ACCENTS.cyan,
  highlightLatest = true,
  latestAccent = ACCENTS.emerald,
  latestSecondaryAccent = ACCENTS.cyan,
  className,
}: {
  /** Series of numbers or { label, value } entries. */
  data: Array<number | { label?: string; value: number }>;
  /** Chart height in CSS pixels. */
  height?: number;
  /** Bottom color stop of the vertical bar gradient. */
  accent?: string;
  /** Top color stop of the vertical bar gradient. */
  secondaryAccent?: string;
  /** Highlight the final bar with emerald-to-cyan glow when true. */
  highlightLatest?: boolean;
  /** Bottom color stop for the highlighted latest bar. */
  latestAccent?: string;
  /** Top color stop for the highlighted latest bar. */
  latestSecondaryAccent?: string;
  className?: string;
}) {
  const reduced = useRM();
  const values = data.map((d) => (typeof d === "number" ? d : d.value));
  const max = Math.max(...values, 1);
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: "some" });

  return (
    <div ref={ref} className={"flex items-end gap-2 " + (className ?? "")} style={{ height }}>
      {values.map((v, i) => {
        const isLast = highlightLatest && i === values.length - 1;
        return (
          <Bar
            key={i}
            value={v}
            max={max}
            height={height}
            accent={isLast ? latestAccent : accent}
            topAccent={isLast ? latestSecondaryAccent : secondaryAccent}
            labelColor={isLast ? latestAccent : accent}
            isHighlighted={isLast}
            reduced={!inView || reduced}
            delay={i * 0.08}
          />
        );
      })}
    </div>
  );
}

/* ============================================================================
 * 5. VelocityTiltSlider — pointer-drag range with velocity-tilting capsule
 * ========================================================================== */

/**
 * A tactile pointer-drag range slider. Dragging the glowing spherical thumb
 * drives `useMotionValue` -> `useTransform` -> `useVelocity` -> `useSpring`:
 * the floating numeric capsule above the thumb tilts with drag velocity
 * (up to +/-18deg) and springs back to 0deg on release. Keyboard accessible.
 */
export function VelocityTiltSlider({
  value = 50,
  min = 0,
  max = 100,
  step = 1,
  width = 300,
  accent = ACCENTS.cyan,
  secondaryAccent = ACCENTS.cobalt,
  formatValue,
  capsuleWidth = 56,
  ariaLabel = "Slider value",
  showGlow = true,
  onChange,
  className,
}: {
  /** Controlled slider value within [min, max]. */
  value?: number;
  /** Minimum selectable value. */
  min?: number;
  /** Maximum selectable value. */
  max?: number;
  /** Discrete increment used for snapping and keyboard navigation. */
  step?: number;
  /** Rendered slider track width in CSS pixels. */
  width?: number;
  /** Gradient start color hex for the fill, capsule text, and thumb highlight. */
  accent?: string;
  /** Gradient end color hex for the cyan-cobalt track fill and glossy thumb depth. */
  secondaryAccent?: string;
  /** Optional formatter for the floating velocity-tilt capsule label. */
  formatValue?: (v: number) => string;
  /** Width of the floating numeric capsule in CSS pixels. */
  capsuleWidth?: number;
  /** Accessible label read by assistive technology on the slider role. */
  ariaLabel?: string;
  /** Toggle neon glow shadows (enable in dark mode, soften in light mode). */
  showGlow?: boolean;
  /** Fired with the step-snapped value on pointer drag or keyboard changes. */
  onChange?: (v: number) => void;
  className?: string;
}) {
  const reduced = useRM();
  const trackRef = useRef<HTMLDivElement>(null);
  const isDraggingRef = useRef(false);
  const animCtrlRef = useRef<{ stop: () => void } | null>(null);

  const safeWidth = Math.max(width, 160);
  const range = max - min || 1;
  const snapToStep = (raw: number) =>
    clamp(min + Math.round((raw - min) / step) * step, min, max);

  const [snapped, setSnapped] = useState<number>(() => snapToStep(value));
  const snappedRef = useRef<number>(snapped);

  const H = 116;
  const thumbW = 30;
  const trackCenter = 76;
  const guideH = 14;
  const capW = capsuleWidth;
  const capH = 32;
  const thumbTop = trackCenter - thumbW / 2;
  const capBottom = thumbTop - guideH;
  const capTop = capBottom - capH;
  const minX = thumbW / 2;
  const edgePad = 4;

  const widthMV = useMotionValue(safeWidth);
  const progress = useMotionValue(clamp((snapped - min) / range, 0, 1));

  useEffect(() => {
    widthMV.set(safeWidth);
  }, [safeWidth, widthMV]);

  useEffect(() => {
    const targetSnapped = clamp(
      min + Math.round((value - min) / step) * step,
      min,
      max,
    );
    if (isDraggingRef.current || targetSnapped === snappedRef.current) return;
    snappedRef.current = targetSnapped;
    setSnapped(targetSnapped);
    const targetP = clamp((targetSnapped - min) / range, 0, 1);
    animCtrlRef.current?.stop();
    if (reduced) {
      progress.jump(targetP);
      return;
    }
    animCtrlRef.current = animate(progress, targetP, {
      type: "spring",
      stiffness: 260,
      damping: 26,
      mass: 0.7,
    });
  }, [value, min, max, step, range, reduced, progress]);

  useEffect(() => () => animCtrlRef.current?.stop(), []);

  // thumb center position (px), reactive to both progress and container width
  const thumbX = useTransform([progress, widthMV], ([p, w]: number[]) => {
    const maxXNow = Math.max(minX, w - thumbW / 2);
    return minX + clamp(p, 0, 1) * (maxXNow - minX);
  });
  // velocity-driven tilt: ±800px/s maps to ±18deg; decays to 0 on release.
  const velocity = useVelocity(thumbX);
  const tiltTarget = useTransform(velocity, [-800, 0, 800], [-18, 0, 18]);
  const tilt = useSpring(tiltTarget, SPRING.tilt);
  const zeroAngle = useMotionValue(0);
  const rot = reduced ? zeroAngle : tilt;
  // capsule lags on a spring and stays clamped inside track bounds so extreme values never clip
  const capFollow = useSpring(thumbX, { stiffness: 340, damping: 34 });
  const rawCapX = reduced ? thumbX : capFollow;
  const capX = useTransform([rawCapX, widthMV], ([x, w]: number[]) => {
    const minCapX = Math.min(w / 2, capW / 2 + edgePad);
    const maxCapX = Math.max(w / 2, w - capW / 2 - edgePad);
    return clamp(x, minCapX, maxCapX);
  });

  const fillScale = useTransform(progress, [0, 1], [0, 1]);
  const numMV = useTransform(progress, (p) => {
    const current = clamp(
      min + Math.round((clamp(p, 0, 1) * range) / step) * step,
      min,
      max,
    );
    return formatValue ? formatValue(current) : formatNumber(current);
  });
  const shown = useMotionValueState(numMV);

  const applyFromClientX = (clientX: number) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const maxXNow = Math.max(minX, rect.width - thumbW / 2);
    const x = clientX - rect.left;
    const p = clamp((x - minX) / (maxXNow - minX || 1), 0, 1);
    progress.set(p);
    const next = snapToStep(min + p * range);
    if (next !== snappedRef.current) {
      snappedRef.current = next;
      setSnapped(next);
      onChange?.(next);
    }
  };

  const startDrag = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    animCtrlRef.current?.stop();
    isDraggingRef.current = true;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    applyFromClientX(e.clientX);
  };
  const moveDrag = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    applyFromClientX(e.clientX);
  };
  const endDrag = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
      e.currentTarget.releasePointerCapture?.(e.pointerId);
    }
  };
  const cancelDrag = () => {
    isDraggingRef.current = false;
  };

  const onKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    let next: number | null = null;
    if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
      next = snapToStep(snappedRef.current - step);
    } else if (e.key === "ArrowRight" || e.key === "ArrowUp") {
      next = snapToStep(snappedRef.current + step);
    } else if (e.key === "Home") {
      next = min;
    } else if (e.key === "End") {
      next = max;
    }
    if (next === null) return;
    e.preventDefault();
    animCtrlRef.current?.stop();
    snappedRef.current = next;
    setSnapped(next);
    const targetP = clamp((next - min) / range, 0, 1);
    if (reduced) {
      progress.jump(targetP);
    } else {
      animCtrlRef.current = animate(progress, targetP, {
        type: "spring",
        stiffness: 320,
        damping: 26,
      });
    }
    onChange?.(next);
  };

  const maxX = Math.max(minX, safeWidth - thumbW / 2);

  return (
    <div
      className={"relative touch-none select-none " + (className ?? "")}
      style={{ width: safeWidth, height: H }}
    >
      {/* floating velocity-tilt capsule + guide */}
      <motion.div
        className="pointer-events-none absolute left-0"
        style={{ top: capTop, width: capW, marginLeft: -capW / 2, x: capX }}
      >
        <motion.div
          className="flex flex-col items-center"
          style={{ rotate: rot, transformOrigin: "50% 100%" }}
        >
          <div
            className="grid place-items-center whitespace-nowrap rounded-full font-mono text-sm font-semibold tabular-nums"
            style={{
              width: capW,
              height: capH,
              color: accent,
              backgroundColor: "var(--glass-2-bg, rgba(255,255,255,0.1))",
              borderTop: "1px solid var(--glass-2-spec, rgba(255,255,255,0.22))",
              boxShadow: showGlow
                ? `0 0 16px ${accent}44, 0 8px 20px rgba(2,6,17,0.45)`
                : "0 4px 14px rgba(15,23,42,0.12), 0 0 0 1px rgba(15,23,42,0.06)",
              backdropFilter: "var(--glass-2-blur, blur(12px))",
              WebkitBackdropFilter: "var(--glass-2-blur, blur(12px))",
            }}
          >
            {shown}
          </div>
          <div
            style={{
              height: guideH,
              width: 1.5,
              background: `linear-gradient(to bottom, ${accent}aa, transparent)`,
            }}
          />
        </motion.div>
      </motion.div>

      {/* track with 44px touch-safe hit target */}
      <div
        ref={trackRef}
        role="slider"
        tabIndex={0}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={snapped}
        aria-valuetext={formatValue ? formatValue(snapped) : String(snapped)}
        aria-label={ariaLabel}
        className="spatial-focus absolute left-0 right-0 flex h-11 cursor-pointer touch-none items-center rounded-full outline-none"
        style={{
          top: trackCenter - 22,
          touchAction: "none",
        }}
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={cancelDrag}
        onLostPointerCapture={cancelDrag}
        onKeyDown={onKey}
      >
        <div
          className="relative w-full overflow-hidden rounded-full"
          style={{
            height: 10,
            backgroundColor: "rgba(148, 163, 184, 0.22)",
            boxShadow: "inset 0 2px 5px rgba(15, 23, 42, 0.14)",
          }}
        >
          <motion.div
            className="absolute left-0 top-0 h-full rounded-full"
            style={{
              width: maxX,
              scaleX: fillScale,
              transformOrigin: "left",
              background: `linear-gradient(90deg, ${accent} 0%, ${secondaryAccent} 100%)`,
              boxShadow: showGlow
                ? `0 0 18px ${accent}88`
                : `0 4px 12px -2px ${secondaryAccent}55`,
            }}
          />
        </div>
      </div>

      {/* 3D glossy spherical thumb */}
      <motion.div
        className="absolute left-0 cursor-grab touch-none active:cursor-grabbing"
        style={{
          top: thumbTop,
          width: thumbW,
          height: thumbW,
          marginLeft: -thumbW / 2,
          x: thumbX,
          touchAction: "none",
        }}
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={cancelDrag}
        onLostPointerCapture={cancelDrag}
        whileTap={reduced ? undefined : { scale: 0.94 }}
        transition={reduced ? INSTANT : SPRING.pop}
      >
        <div
          className="relative h-full w-full rounded-full"
          style={{
            background: `radial-gradient(circle at 32% 28%, #FFFFFF 0%, #E0F2FE 20%, ${accent} 58%, ${secondaryAccent} 100%)`,
            boxShadow: showGlow
              ? `0 0 22px ${accent}bb, 0 6px 14px rgba(2,6,17,0.5), inset -3px -4px 8px rgba(15,23,42,0.45), inset 2px 3px 5px rgba(255,255,255,0.95)`
              : `0 8px 18px -4px rgba(37,99,235,0.45), 0 0 0 3px #FFFFFF, inset -3px -4px 7px rgba(30,58,138,0.38), inset 2px 3px 5px rgba(255,255,255,0.95)`,
          }}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-[22%] top-[18%] h-2 w-2.5 -rotate-25 rounded-full bg-white/90 blur-[0.4px]"
          />
        </div>
      </motion.div>
    </div>
  );
}

/* ============================================================================
 * 6. LiquidHeart — realistic 3D metallic-and-glass studio heart
 * ========================================================================== */

/** Plump symmetrical studio heart silhouette in a 200x204 viewBox. */
const STUDIO_HEART_PATH =
  "M 100 153 C 92 147 24 107 24 63 C 24 39 43 22 66 22 C 81 22 93 31 100 44 " +
  "C 107 31 119 22 134 22 C 157 22 176 39 176 63 C 176 107 108 147 100 153 Z";

/** Default interactive cycle: starts lushly pre-filled at 68%. */
const DEFAULT_HEART_LEVELS: readonly number[] = [68, 84, 100, 38];

/** Subtle rising micro-bubbles inside the liquid heart vessel. */
const HEART_BUBBLES = [
  { cx: 76, r: 2.3, delay: 0.0, dur: 4.1, dy: -46 },
  { cx: 92, r: 1.7, delay: 0.8, dur: 3.6, dy: -50 },
  { cx: 112, r: 2.6, delay: 1.5, dur: 4.5, dy: -42 },
  { cx: 124, r: 1.8, delay: 2.2, dur: 3.9, dy: -38 },
  { cx: 84, r: 1.6, delay: 2.9, dur: 4.3, dy: -48 },
  { cx: 101, r: 2.0, delay: 0.5, dur: 4.8, dy: -54 },
  { cx: 132, r: 1.5, delay: 1.9, dur: 3.7, dy: -34 },
] as const;

/**
 * A realistic 3D metallic-and-glass studio heart resting above a dark brushed
 * plinth with crimson floor reflection. Pre-filled at 68% by default; tapping
 * cycles smoothly through 68% -> 84% -> 100% -> 38% -> 68% with spring slosh,
 * dual layered ruby/coral-orange waves, rising micro-bubbles, a glowing ECG
 * shimmer line across the liquid, and curved glass specular reflections.
 */
export function LiquidHeart({
  size = 196,
  stages = 4,
  fillLevels = DEFAULT_HEART_LEVELS,
  accent = ACCENTS.rose,
  onStageChange,
  onFillChange,
  className,
}: {
  /** Rendered width and height of the studio heart object in CSS pixels. */
  size?: number;
  /** Legacy stage count exposed in ARIA metadata when fillLevels uses defaults. */
  stages?: number;
  /** Ordered fill percentages cycled on each tap (defaults to [68, 84, 100, 38]). */
  fillLevels?: readonly number[];
  /** Primary rose/coral accent hex controlling halo glow. */
  accent?: string;
  /** Optional callback firing with the 1-indexed stage count or index. */
  onStageChange?: (stage: number) => void;
  /** Optional callback firing with the active fill percentage and cycle index. */
  onFillChange?: (percent: number, index: number) => void;
  className?: string;
}) {
  const reduced = useRM();
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const levels = fillLevels.length > 0 ? fillLevels : DEFAULT_HEART_LEVELS;
  const [levelIdx, setLevelIdx] = useState(0);
  const slosh = useAnimationControls();
  const ecgGlow = useAnimationControls();
  const timer = useRef<number | null>(null);

  const percent = clamp(levels[levelIdx % levels.length], 0, 100);
  const ratio = percent / 100;

  const TOP = 24;
  const BOT = 151;
  const surfaceY = BOT - ratio * (BOT - TOP);

  const { source, spring } = useFollowSpring(surfaceY, SPRING.needle);
  // Keep the ECG heartbeat line centered cleanly inside the visible heart belly across 38%-100%.
  const ecgY = useTransform(spring, (sy) => Math.max(76, sy + 20));
  useEffect(() => {
    if (reduced) {
      source.jump(surfaceY);
      spring.jump(surfaceY);
      return;
    }
    source.set(surfaceY);
  }, [surfaceY, reduced, source, spring]);

  useEffect(() => () => {
    if (timer.current !== null) window.clearTimeout(timer.current);
  }, []);

  const advance = () => {
    const nextIdx = (levelIdx + 1) % levels.length;
    const nextPercent = clamp(levels[nextIdx], 0, 100);
    setLevelIdx(nextIdx);
    onStageChange?.(nextIdx + 1);
    onFillChange?.(nextPercent, nextIdx);
    if (reduced) return;
    timer.current = window.setTimeout(() => {
      slosh.start({
        rotate: [0, 3.6, -3.2, 1.6, -0.6, 0],
        x: [0, 10, -7, 3, -1, 0],
        transition: { duration: 0.9, times: [0, 0.28, 0.56, 0.76, 0.9, 1], ease: "easeOut" },
      });
      ecgGlow.start({
        scale: [1, 1.06, 1],
        opacity: [0.85, 1, 0.85],
        transition: { duration: 0.55, ease: "easeOut" },
      });
    }, 0);
  };

  const frontWaveId = `heart-front-${uid}`;
  const backWaveId = `heart-back-${uid}`;
  const cavityId = `heart-cavity-${uid}`;
  const bezelOuterId = `heart-bezel-out-${uid}`;
  const bezelMidId = `heart-bezel-mid-${uid}`;
  const plinthSideId = `heart-plinth-side-${uid}`;
  const plinthTopId = `heart-plinth-top-${uid}`;
  const floorGlowId = `heart-floor-glow-${uid}`;
  const haloId = `heart-halo-${uid}`;
  const glassLeftId = `heart-glass-l-${uid}`;
  const clipId = `heart-clip-${uid}`;
  const glowFilterId = `heart-ecg-glow-${uid}`;
  const vesselShadowId = `heart-shadow-${uid}`;

  // Gentle breathing opacity on the ambient crimson glow, scaling with fill level.
  const haloOpacity = 0.28 + ratio * 0.58;
  const floorGlowOpacity = 0.36 + ratio * 0.54;

  // Compact ECG pulse path spanning across the visible liquid core (centered around y=0).
  const ecgPath =
    "M 18 0 L 70 0 L 76 0 L 82 -8 L 88 8 L 96 -16 L 104 12 L 112 -6 L 118 0 L 128 0 L 182 0";

  return (
    <motion.button
      type="button"
      onClick={advance}
      whileTap={reduced ? undefined : { scale: 0.955 }}
      transition={SPRING.pop}
      className={"relative block cursor-pointer select-none " + (className ?? "")}
      style={{
        width: size,
        height: Math.round(size * 1.02),
        padding: 0,
        border: 0,
        background: "transparent",
      }}
      aria-label={`Patient care heart, ${percent}% filled. Tap to cycle fill level (${levelIdx + 1} of ${stages}).`}
      aria-valuetext={`${percent}% filled`}
    >
      <svg
        width="100%"
        height="100%"
        viewBox="0 0 200 204"
        className="overflow-visible"
      >
        <defs>
          {/* Ambient radial rose halo behind vessel */}
          <radialGradient id={haloId} cx="50%" cy="48%" r="50%">
            <stop offset="0%" stopColor={accent} stopOpacity="0.62" />
            <stop offset="48%" stopColor="#FB7185" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#F43F5E" stopOpacity="0" />
          </radialGradient>

          {/* Smoked burgundy-obsidian glass interior chamber */}
          <radialGradient id={cavityId} cx="38%" cy="30%" r="72%">
            <stop offset="0%" stopColor="#4C1D30" stopOpacity="0.62" />
            <stop offset="55%" stopColor="#1E0B16" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#0D060D" stopOpacity="0.96" />
          </radialGradient>

          {/* Back deep-ruby liquid wave */}
          <linearGradient id={backWaveId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#BE123C" />
            <stop offset="45%" stopColor="#9F1239" />
            <stop offset="100%" stopColor="#6A0B28" />
          </linearGradient>

          {/* Front luminous coral-orange liquid wave */}
          <linearGradient id={frontWaveId} x1="0" y1="0" x2="0.25" y2="1">
            <stop offset="0%" stopColor="#FFE4E6" stopOpacity="0.96" />
            <stop offset="8%" stopColor="#FB7185" />
            <stop offset="46%" stopColor="#F43F5E" />
            <stop offset="100%" stopColor="#F97316" />
          </linearGradient>

          {/* Brushed dark titanium outer bevel */}
          <linearGradient id={bezelOuterId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#475569" />
            <stop offset="30%" stopColor="#1E293B" />
            <stop offset="65%" stopColor="#334155" />
            <stop offset="100%" stopColor="#0F172A" />
          </linearGradient>

          {/* Thick brushed silver/titanium metallic bezel sheen */}
          <linearGradient id={bezelMidId} x1="12%" y1="8%" x2="88%" y2="92%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="18%" stopColor="#94A3B8" />
            <stop offset="36%" stopColor="#F1F5F9" />
            <stop offset="56%" stopColor="#475569" />
            <stop offset="76%" stopColor="#CBD5E1" />
            <stop offset="90%" stopColor="#64748B" />
            <stop offset="100%" stopColor="#F8FAFC" />
          </linearGradient>

          {/* Studio pedestal metallic gradients */}
          <linearGradient id={plinthSideId} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#0F172A" />
            <stop offset="22%" stopColor="#475569" />
            <stop offset="50%" stopColor="#1E293B" />
            <stop offset="78%" stopColor="#334155" />
            <stop offset="100%" stopColor="#020617" />
          </linearGradient>
          <linearGradient id={plinthTopId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1E293B" />
            <stop offset="100%" stopColor="#090E1A" />
          </linearGradient>
          <radialGradient id={floorGlowId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFE4E6" stopOpacity="0.85" />
            <stop offset="28%" stopColor="#FB7185" stopOpacity="0.72" />
            <stop offset="68%" stopColor="#F43F5E" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#9F1239" stopOpacity="0" />
          </radialGradient>

          {/* Curved glass specular highlight gradient */}
          <linearGradient id={glassLeftId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.76" />
            <stop offset="55%" stopColor="#FFFFFF" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>

          <clipPath id={clipId}>
            <path d={STUDIO_HEART_PATH} />
          </clipPath>

          <filter id={glowFilterId} x="-30%" y="-60%" width="160%" height="220%">
            <feGaussianBlur stdDeviation="2.2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          <filter id={vesselShadowId} x="-30%" y="-30%" width="160%" height="160%">
            <feDropShadow dx="0" dy="10" stdDeviation="8" floodColor="#881337" floodOpacity="0.36" />
          </filter>
        </defs>

        {/* Soft radial rose halo behind heart, intensifies with fill level */}
        <motion.circle
          cx="100"
          cy="86"
          r="92"
          fill={`url(#${haloId})`}
          animate={{ opacity: haloOpacity }}
          transition={reduced ? INSTANT : { duration: 0.6, ease: EASE }}
        />

        {/* Sleek dark metallic studio pedestal / plinth */}
        <g aria-hidden="true">
          {/* Pedestal ambient ground shadow */}
          <ellipse cx="100" cy="187" rx="74" ry="10" fill="#020617" fillOpacity="0.32" />
          {/* Cylindrical metallic plinth side rim */}
          <path
            d="M 36 171 L 36 180 A 64 11 0 0 0 164 180 L 164 171 Z"
            fill={`url(#${plinthSideId})`}
          />
          {/* Bottom metallic rim glint */}
          <path
            d="M 36 180 A 64 11 0 0 0 164 180"
            fill="none"
            stroke="#94A3B8"
            strokeOpacity="0.38"
            strokeWidth="0.9"
          />
          {/* Top plinth metallic outer bevel */}
          <ellipse
            cx="100"
            cy="171"
            rx="64"
            ry="11"
            fill="#334155"
            stroke="#CBD5E1"
            strokeOpacity="0.48"
            strokeWidth="1"
          />
          {/* Recessed glossy obsidian top deck */}
          <ellipse cx="100" cy="170.5" rx="58" ry="8.8" fill={`url(#${plinthTopId})`} />
          {/* Soft glowing crimson floor reflection beneath the heart */}
          <motion.ellipse
            cx="100"
            cy="170.5"
            rx="46"
            ry="6.6"
            fill={`url(#${floorGlowId})`}
            animate={
              reduced
                ? { opacity: floorGlowOpacity }
                : { opacity: [floorGlowOpacity * 0.86, floorGlowOpacity, floorGlowOpacity * 0.86] }
            }
            transition={
              reduced
                ? INSTANT
                : { duration: 2.8, repeat: Infinity, ease: "easeInOut" }
            }
          />
          <ellipse cx="100" cy="170" rx="16" ry="2.2" fill="#FFE4E6" fillOpacity="0.72" />
        </g>

        {/* Heart glass vessel group with soft crimson studio drop shadow */}
        <g filter={`url(#${vesselShadowId})`}>
          {/* Smoked glass chamber cavity backing */}
          <path d={STUDIO_HEART_PATH} fill={`url(#${cavityId})`} />

          {/* Clipped sloshing dual waves + rising micro-bubbles + ECG line */}
          <g clipPath={`url(#${clipId})`}>
            <motion.g style={{ y: spring }}>
              <motion.g
                animate={slosh}
                style={{ transformBox: "fill-box", transformOrigin: "center" }}
              >
                {/* Dual layered waves: back deep ruby, front glowing coral-orange */}
                <LiquidWaves
                  width={212}
                  bottom={220}
                  amplitude={4.4}
                  wavelength={42}
                  fillId={frontWaveId}
                  backFillId={backWaveId}
                  backOffsetY={-4.5}
                  reduced={reduced}
                />

                {/* Soft glowing meniscus edge highlight */}
                <motion.path
                  d={wavePath(-42, 212, 4.4, 42, 2.1, 10)}
                  fill="#FFE4E6"
                  fillOpacity="0.24"
                  animate={reduced ? {} : { x: [0, 42] }}
                  transition={
                    reduced
                      ? INSTANT
                      : { repeat: Infinity, duration: 3.8, ease: "linear" }
                  }
                />

                {/* Animated rising micro-bubbles inside the fluid */}
                {HEART_BUBBLES.map((b, i) => (
                  <motion.circle
                    key={i}
                    cx={b.cx}
                    cy={56}
                    r={b.r}
                    fill="#FFE4E6"
                    fillOpacity="0.58"
                    stroke="#FFFFFF"
                    strokeWidth="0.4"
                    animate={
                      reduced
                        ? { y: b.dy * 0.45, opacity: 0.48 }
                        : { y: [0, b.dy], opacity: [0, 0.82, 0] }
                    }
                    transition={
                      reduced
                        ? INSTANT
                        : {
                            duration: b.dur,
                            delay: b.delay,
                            repeat: Infinity,
                            ease: "easeOut",
                          }
                    }
                  />
                ))}
              </motion.g>
            </motion.g>

            {/* Subtle glowing white-rose ECG heartbeat shimmer line clamped inside heart belly */}
            <motion.g style={{ y: ecgY }}>
              <motion.g
                animate={ecgGlow}
                style={{ transformBox: "fill-box", transformOrigin: "center" }}
              >
                <path
                  d={ecgPath}
                  fill="none"
                  stroke="#FFF1F2"
                  strokeOpacity="0.92"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  filter={`url(#${glowFilterId})`}
                />
                {reduced ? null : (
                  <motion.path
                    d={ecgPath}
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray="48 180"
                    animate={{ strokeDashoffset: [228, 0] }}
                    transition={{
                      duration: 2.8,
                      repeat: Infinity,
                      ease: "easeInOut",
                    }}
                  />
                )}
              </motion.g>
            </motion.g>

            {/* Warm internal rose depth bounce along lower cavity */}
            <path
              d={STUDIO_HEART_PATH}
              fill="none"
              stroke="#FB7185"
              strokeOpacity="0.32"
              strokeWidth="10"
            />

            {/* Curved translucent white glass specular highlight arcs */}
            <path
              d="M 38 66 C 36 42 54 29 74 31 C 59 37 48 49 46 69 C 44 74 38 72 38 66 Z"
              fill={`url(#${glassLeftId})`}
            />
            <ellipse
              cx="55"
              cy="40"
              rx="6.2"
              ry="3.1"
              transform="rotate(-34 55 40)"
              fill="#FFFFFF"
              fillOpacity="0.72"
            />
            <path
              d="M 134 32 C 150 35 162 48 163 65"
              fill="none"
              stroke="#FFFFFF"
              strokeOpacity="0.42"
              strokeWidth="4.2"
              strokeLinecap="round"
            />
            <path
              d="M 149 100 C 138 119 124 134 109 143"
              fill="none"
              stroke="#FFE4E6"
              strokeOpacity="0.48"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
          </g>

          {/* Thick brushed silver/titanium metallic bezel frame + inner bevel */}
          <path
            d={STUDIO_HEART_PATH}
            fill="none"
            stroke={`url(#${bezelOuterId})`}
            strokeWidth="11.5"
            strokeLinejoin="round"
          />
          <path
            d={STUDIO_HEART_PATH}
            fill="none"
            stroke={`url(#${bezelMidId})`}
            strokeWidth="7.4"
            strokeLinejoin="round"
          />
          {/* Inner dark recessed bevel shadow */}
          <path
            d={STUDIO_HEART_PATH}
            fill="none"
            stroke="#0F172A"
            strokeOpacity="0.52"
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          {/* Crisp specular highlight glint tracing the metallic outer shoulder */}
          <path
            d="M 32 63 C 32 41 48 27 68 27 C 81 27 92 34 99 45"
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.82"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <path
            d="M 168 64 C 167 98 124 131 104 146"
            fill="none"
            stroke="#FBCFE8"
            strokeOpacity="0.55"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        </g>
      </svg>
    </motion.button>
  );
}

/* ============================================================================
 * 7. MorphActionButton (+ CometRing + CheckMorph)
 * ========================================================================== */

/** A rotating comet-tail loading ring. */
export function CometRing({
  size = 22,
  accent = ACCENTS.cyan,
  reduced = false,
}: {
  size?: number;
  accent?: string;
  reduced?: boolean;
}) {
  const c = size / 2;
  const r = c - 3;
  const C = 2 * Math.PI * r;
  const tail = C * 0.24;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <circle cx={c} cy={c} r={r} fill="none" stroke={accent} strokeOpacity={0.18} strokeWidth={2.5} />
      <motion.g
        style={{ transformBox: "fill-box", transformOrigin: "50% 50%" }}
        animate={reduced ? {} : { rotate: 360 }}
        transition={reduced ? INSTANT : { repeat: Infinity, duration: 0.9, ease: "linear" }}
      >
        <circle
          cx={c}
          cy={c}
          r={r}
          fill="none"
          stroke={accent}
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeDasharray={`${tail} ${C - tail}`}
          style={{ filter: `drop-shadow(0 0 3px ${accent})` }}
        />
      </motion.g>
    </svg>
  );
}

/** An SVG checkmark that draws itself in via pathLength. */
export function CheckMorph({
  size = 22,
  accent = ACCENTS.emerald,
  reduced = false,
}: {
  size?: number;
  accent?: string;
  reduced?: boolean;
}) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <motion.path
        d="M4 12.5 L10 18.5 L20 6.5"
        stroke={accent}
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={reduced ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={reduced ? INSTANT : { duration: 0.45, ease: EASE }}
      />
    </svg>
  );
}

export type MorphStatus = "idle" | "loading" | "success";

/**
 * A self-driving multi-state button: Idle Label -> CometRing loader ->
 * CheckMorph + "Done". Uses `layout` + `AnimatePresence` for the state
 * morph. Click idle to start; click Done to reset. `onStateChange` observes
 * transitions; `onComplete` fires when the flow finishes.
 */
export function MorphActionButton({
  label = "Book",
  successLabel = "Done",
  icon: Icon,
  accent = ACCENTS.cyan,
  loadingDuration = 1600,
  resetDelay,
  variant = "glass",
  onBeforeStart,
  onStateChange,
  onComplete,
  className,
}: {
  /** Idle state button text. */
  label?: string;
  /** Label shown beside CheckMorph when the flow reaches success (default "Done"). */
  successLabel?: string;
  /** Optional leading lucide icon shown in the idle state. */
  icon?: LucideIcon;
  /** Primary accent hex color used for the CometRing loader. */
  accent?: string;
  /** Milliseconds spent in the loading state before transitioning to success. */
  loadingDuration?: number;
  /** Optional milliseconds to auto-reset from success back to idle. */
  resetDelay?: number;
  /** Visual styling mode ("glass" default, solid "accent", or rich WhatsApp "emerald"). */
  variant?: "glass" | "accent" | "emerald";
  /** Optional validation guard executed before entering the loading state. */
  onBeforeStart?: () => boolean;
  /** Fired whenever the button transitions between idle, loading, and success. */
  onStateChange?: (s: MorphStatus) => void;
  /** Fired once when loading finishes and success is entered. */
  onComplete?: () => void;
  className?: string;
}) {
  const reduced = useRM();
  const [status, setStatus] = useState<MorphStatus>("idle");
  const timer = useRef<number | null>(null);
  const resetTimer = useRef<number | null>(null);
  const reported = useRef<MorphStatus | null>(null);

  useEffect(() => {
    if (reported.current === status) return;
    reported.current = status;
    onStateChange?.(status);
  }, [status, onStateChange]);

  useEffect(
    () => () => {
      if (timer.current !== null) window.clearTimeout(timer.current);
      if (resetTimer.current !== null) window.clearTimeout(resetTimer.current);
    },
    [],
  );

  const click = () => {
    if (status === "idle") {
      if (onBeforeStart && !onBeforeStart()) return;
      setStatus("loading");
      timer.current = window.setTimeout(() => {
        setStatus("success");
        onComplete?.();
        if (resetDelay && resetDelay > 0) {
          resetTimer.current = window.setTimeout(() => {
            setStatus("idle");
            resetTimer.current = null;
          }, resetDelay);
        }
        timer.current = null;
      }, loadingDuration);
    } else if (status === "success") {
      if (resetTimer.current !== null) {
        window.clearTimeout(resetTimer.current);
        resetTimer.current = null;
      }
      setStatus("idle");
    }
  };

  const successAccent = "var(--accent-emerald, #10B981)";
  const isAccentIdle = variant === "accent" && status === "idle";
  const isEmeraldIdle = variant === "emerald" && status === "idle";
  const isSolidIdle = isAccentIdle || isEmeraldIdle;

  const content: Record<MorphStatus, ReactNode> = {
    idle: (
      <span className="flex items-center justify-center gap-2 whitespace-nowrap">
        {Icon ? <Icon size={18} strokeWidth={2.1} className="shrink-0" /> : null}
        <span className="text-sm font-semibold">{label}</span>
      </span>
    ),
    loading: <CometRing size={22} accent={variant === "emerald" ? "#10B981" : accent} reduced={reduced} />,
    success: (
      <span className="flex items-center justify-center gap-2 whitespace-nowrap">
        <CheckMorph size={20} accent={successAccent} reduced={reduced} />
        <span className="text-sm font-semibold">{successLabel}</span>
      </span>
    ),
  };

  return (
    <motion.button
      type="button"
      layout
      onClick={click}
      whileTap={reduced ? undefined : { scale: 0.97 }}
      transition={SPRING.pop}
      className={
        "spatial-focus relative h-12 cursor-pointer overflow-hidden rounded-full px-5 " +
        (className ?? "")
      }
      style={{
        background:
          status === "success"
            ? "var(--queue-pill-bg, rgba(16,185,129,0.14))"
            : isEmeraldIdle
              ? "linear-gradient(135deg, #10B981 0%, #059669 100%)"
              : isAccentIdle
                ? "var(--grad-brand)"
                : "var(--glass-2-bg, rgba(255,255,255,0.06))",
        borderTop:
          status === "success"
            ? "1px solid var(--queue-pill-spec, rgba(16,185,129,0.4))"
            : isSolidIdle
              ? "1px solid rgba(255,255,255,0.34)"
              : "1px solid var(--glass-2-spec, rgba(255,255,255,0.15))",
        color:
          status === "success"
            ? successAccent
            : isSolidIdle
              ? "#FFFFFF"
              : "var(--text-primary, #F1F5F9)",
        textShadow: isSolidIdle ? "0 1px 1px rgba(0, 0, 0, 0.14)" : undefined,
        boxShadow:
          status === "success"
            ? "0 0 22px rgba(16,185,129,0.32)"
            : isEmeraldIdle
              ? "0 12px 30px -8px rgba(16,185,129,0.52)"
              : isAccentIdle
                ? "var(--accent-glow, 0 10px 26px -8px rgba(14,165,233,0.48))"
                : "var(--glass-2-shadow, 0 8px 24px rgba(2,6,17,0.55), inset 0 1px 0 rgba(255,255,255,0.14))",
        backdropFilter: isSolidIdle ? undefined : "var(--glass-2-blur, blur(32px))",
        WebkitBackdropFilter: isSolidIdle ? undefined : "var(--glass-2-blur, blur(32px))",
      }}
      aria-busy={status === "loading"}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={status}
          className="flex items-center justify-center"
          initial={reduced ? false : { opacity: 0, x: 12 }}
          animate={{ opacity: 1, x: 0 }}
          exit={reduced ? undefined : { opacity: 0, x: -12 }}
          transition={reduced ? INSTANT : { duration: 0.18, ease: "easeOut" }}
        >
          {content[status]}
        </motion.span>
      </AnimatePresence>
    </motion.button>
  );
}

/* ============================================================================
 * 8. PulseBars — 5-bar heartbeat equalizer for live queue status
 * ========================================================================== */

/**
 * Five vertical bars pulsing in a heartbeat rhythm for live clinic queue
 * activity. `active` toggles the live loop; `level` (0-1) sets peak
 * amplitude. Under reduced motion the bars rest at a static height.
 */
export function PulseBars({
  active = true,
  level = 0.8,
  height = 48,
  bars = 5,
  accent = ACCENTS.emerald,
  className,
}: {
  active?: boolean;
  level?: number;
  height?: number;
  bars?: number;
  accent?: string;
  className?: string;
}) {
  const reduced = useRM();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: "some" });

  // Per-bar durations/phases for an organic heartbeat.
  const durations = [1.15, 0.95, 1.35, 1.0, 1.25];
  const hi = clamp(level, 0.1, 1);
  const keyframes = [0.2, hi * 0.6, hi * 0.85, hi * 0.6, 0.2];
  const times = [0, 0.25, 0.5, 0.75, 1];
  const live = active && inView && !reduced;

  return (
    <div ref={ref} className={"flex items-end gap-1.5 " + (className ?? "")} style={{ height }}>
      {Array.from({ length: bars }, (_, i) => (
        <motion.div
          key={i}
          className="flex-1 rounded-full"
          style={{
            height,
            transformOrigin: "bottom",
            background: `linear-gradient(to top, ${accent}44, ${accent})`,
            boxShadow: `0 0 10px ${accent}44`,
          }}
          animate={live ? { scaleY: keyframes } : { scaleY: reduced ? hi : 0.24 }}
          transition={
            live
              ? { duration: durations[i % durations.length], times, repeat: Infinity, ease: "easeInOut" }
              : INSTANT
          }
        />
      ))}
    </div>
  );
}

/* ============================================================================
 * 9a. SkeletonSweep — shimmering glass skeleton loader
 * ========================================================================== */

/**
 * A frosted-glass skeleton placeholder for smooth tab/list transitions.
 * A diagonal shimmer band sweeps across continuously (frozen when reduced
 * motion is requested or `active` is false).
 */
export function SkeletonSweep({
  lines = 3,
  active = true,
  height = 16,
  accent = "rgba(255,255,255,0.14)",
  className,
}: {
  lines?: number;
  active?: boolean;
  height?: number;
  accent?: string;
  className?: string;
}) {
  const reduced = useRM();
  const shimmer = active && !reduced;

  return (
    <div className={"relative overflow-hidden rounded-2xl " + (className ?? "")}>
      <div
        className="rounded-2xl border-t border-white/14 bg-white/[0.05] p-4 backdrop-blur-2xl"
        style={{ boxShadow: "inset 0 1px 0 rgba(255,255,255,0.04)" }}
      >
        <div className="mb-3 flex items-center gap-3">
          <div className="h-10 w-10 rounded-full" style={{ background: accent }} />
          <div className="h-3 flex-1 rounded-full" style={{ background: accent }} />
        </div>
        {Array.from({ length: lines }, (_, i) => (
          <div
            key={i}
            className="mt-2 rounded-full"
            style={{ height, width: `${100 - (i % 2) * 18 - 4}%`, background: accent }}
          />
        ))}
      </div>

      {/* sweeping shimmer band (transform-only) */}
      <motion.div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "linear-gradient(100deg, transparent 20%, rgba(255,255,255,0.14) 50%, transparent 80%)",
        }}
        initial={shimmer ? { x: "-100%" } : { x: 0 }}
        animate={shimmer ? { x: ["-100%", "200%"] } : { x: 0 }}
        transition={shimmer ? { repeat: Infinity, duration: 1.6, ease: "easeInOut" } : INSTANT}
      />
    </div>
  );
}

/* ============================================================================
 * 9b. GridRipple — 5x5 dot grid with concentric ripple for modal reveals
 * ========================================================================== */

/**
 * A 5x5 rounded-dot grid with a concentric wave ripple. Dots scale in from
 * the center outward while rings expand — ideal for modal reveals. Set
 * `loop` for an ambient repeating ripple (default is a single reveal).
 */
export function GridRipple({
  size = 220,
  accent = ACCENTS.cyan,
  loop = false,
  reduced: reducedProp,
  className,
}: {
  size?: number;
  accent?: string;
  loop?: boolean;
  reduced?: boolean;
  className?: string;
}) {
  const internal = useRM();
  const rm = reducedProp ?? internal;
  const n = 5;
  const gap = size / n;
  const dot = gap * 0.34;
  const cells: Array<{ r: number; c: number; dist: number; key: string }> = [];
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      cells.push({ r, c, dist: Math.max(Math.abs(r - 2), Math.abs(c - 2)), key: `${r}-${c}` });
    }
  }
  const ringDelays = [0, 0.28, 0.56];

  return (
    <div
      className={"relative " + (className ?? "")}
      style={{ width: size, height: size }}
      aria-hidden
    >
      {/* expanding concentric rings */}
      {ringDelays.map((delay, i) => (
        <motion.div
          key={i}
          className="absolute"
          style={{
            inset: 0,
            margin: "auto",
            width: size * 0.3,
            height: size * 0.3,
            borderRadius: "9999px",
            border: `1.5px solid ${accent}`,
            boxShadow: `0 0 18px ${accent}44`,
          }}
          initial={{ scale: 0.2, opacity: 0 }}
          animate={rm ? { scale: 1, opacity: 0.4 } : { scale: [0.2, 2.4], opacity: [0.5, 0] }}
          transition={
            rm
              ? INSTANT
              : {
                  delay,
                  duration: 1.6,
                  ease: "easeOut",
                  repeat: loop ? Infinity : 0,
                  repeatDelay: loop ? 0.4 : 0,
                }
          }
        />
      ))}

      {/* 5x5 dots, scale-in by ring distance */}
      {cells.map((cell) => (
        <motion.div
          key={cell.key}
          className="absolute"
          style={{
            left: cell.c * gap + (gap - dot) / 2,
            top: cell.r * gap + (gap - dot) / 2,
            width: dot,
            height: dot,
            borderRadius: "9999px",
            background: accent,
            boxShadow: `0 0 8px ${accent}66`,
          }}
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 0.9 }}
          transition={rm ? INSTANT : { ...SPRING.pop, delay: cell.dist * 0.07 + 0.15 }}
        />
      ))}
    </div>
  );
}

/* ============================================================================
 * 10a. CalendarTile — flip-animated date card
 * ========================================================================== */

function DateFace({ month, day, accent }: { month: string; day: number | string; accent: string }) {
  return (
    <div
      className="flex h-full w-full flex-col items-center justify-center rounded-2xl"
      style={{
        backfaceVisibility: "hidden",
        backgroundColor: "var(--glass-2-bg, rgba(255,255,255,0.05))",
        borderTop: "1px solid var(--glass-2-spec, rgba(255,255,255,0.14))",
        boxShadow: "var(--glass-2-shadow, inset 0 1px 0 rgba(255,255,255,0.04))",
        backdropFilter: "var(--glass-2-blur, blur(40px))",
        WebkitBackdropFilter: "var(--glass-2-blur, blur(40px))",
      }}
    >
      <span
        className="font-mono font-semibold uppercase tracking-[0.22em]"
        style={{ fontSize: 12, color: "var(--text-secondary, #94a3b8)" }}
      >
        {month}
      </span>
      <span
        className="mt-0.5 font-mono tabular-nums"
        style={{ color: accent, fontSize: 38, fontWeight: 700, lineHeight: 1 }}
      >
        {day}
      </span>
    </div>
  );
}

/**
 * A 3D flip-animated date card: a month header and a bold day number.
 * The face springs in from -90deg on mount; when `month`/`day` change the
 * outgoing face rotates to +90deg while the new face springs in from -90deg,
 * reading as one continuous card flip. Reduced motion swaps instantly.
 */
export function CalendarTile({
  month = "APR",
  day = 14,
  size = 128,
  accent = ACCENTS.cyan,
  className,
}: {
  month?: string;
  day?: number | string;
  size?: number;
  accent?: string;
  className?: string;
}) {
  const reduced = useRM();

  return (
    <div
      className={"relative " + (className ?? "")}
      style={{ width: size, height: size, perspective: 900 }}
    >
      <AnimatePresence>
        <motion.div
          key={`${month}-${String(day)}`}
          className="absolute inset-0"
          style={{ transformStyle: "preserve-3d", transformOrigin: "center" }}
          initial={reduced ? false : { rotateY: -90, opacity: 0.4 }}
          animate={{ rotateY: 0, opacity: 1 }}
          exit={reduced ? undefined : { rotateY: 90, opacity: 0.4 }}
          transition={reduced ? INSTANT : { ...SPRING.needle, delay: 0.06 }}
        >
          <DateFace month={month} day={day} accent={accent} />
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

/* ============================================================================
 * 10b. TactileStepper — - / count / + pill stepper with push-up numbers
 * ========================================================================== */

/**
 * A crisp - / count / + pill stepper. On every change the number pushes up:
 * the new value slides in from below while the old one pushes out above.
 * Fully controlled.
 */
export function TactileStepper({
  value,
  onChange,
  min = 0,
  max = Number.MAX_SAFE_INTEGER,
  step = 1,
  accent = ACCENTS.cyan,
  className,
}: {
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
  accent?: string;
  className?: string;
}) {
  const reduced = useRM();
  const dec = () => onChange(Math.max(min, value - step));
  const inc = () => onChange(Math.min(max, value + step));
  const decDisabled = value <= min;
  const incDisabled = value >= max;

  const btn =
    "spatial-focus grid h-11 w-11 cursor-pointer place-items-center rounded-full transition-opacity disabled:cursor-not-allowed disabled:opacity-35";

  const btnStyle = {
    backgroundColor: "var(--pill-thumb-bg, rgba(255,255,255,0.06))",
    borderTop: "1px solid var(--pill-thumb-spec, rgba(255,255,255,0.12))",
    boxShadow: "0 2px 8px rgba(2,6,17,0.12)",
  };

  return (
    <div
      className={"inline-flex items-center gap-1 rounded-full p-1.5 " + (className ?? "")}
      style={{
        backgroundColor: "var(--surface-inset-bg, rgba(255,255,255,0.05))",
        borderTop: "1px solid var(--glass-1-spec, rgba(255,255,255,0.14))",
        boxShadow: "var(--surface-inset-shadow, inset 0 1px 0 rgba(255,255,255,0.04))",
      }}
    >
      <motion.button
        type="button"
        whileTap={reduced ? undefined : { scale: 0.86 }}
        transition={SPRING.pop}
        onClick={dec}
        disabled={decDisabled}
        className={btn}
        style={btnStyle}
        aria-label="Decrease"
      >
        <Minus size={18} strokeWidth={2.4} style={{ color: accent }} />
      </motion.button>

      <div className="relative h-11 w-12 overflow-hidden">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={value}
            className="absolute inset-0 grid place-items-center font-mono text-lg font-semibold tabular-nums"
            style={{ color: "var(--text-primary, #F1F5F9)" }}
            initial={reduced ? false : { y: 26, opacity: 0, scale: 0.85 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={reduced ? undefined : { y: -26, opacity: 0, scale: 0.85 }}
            transition={reduced ? INSTANT : SPRING.soft}
          >
            {value}
          </motion.span>
        </AnimatePresence>
      </div>

      <motion.button
        type="button"
        whileTap={reduced ? undefined : { scale: 0.86 }}
        transition={SPRING.pop}
        onClick={inc}
        disabled={incDisabled}
        className={btn}
        style={btnStyle}
        aria-label="Increase"
      >
        <Plus size={18} strokeWidth={2.4} style={{ color: accent }} />
      </motion.button>
    </div>
  );
}
