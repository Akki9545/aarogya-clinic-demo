import type { Easing, Transition } from "framer-motion";

/**
 * Shared motion constants for the Spatial Medical Clinic design system.
 * All spring / easing physics live here so every component behaves
 * cohesively and every animation stays GPU-friendly
 * (transform, opacity, pathLength only).
 */

/** A single physical spring preset. */
export interface SpringPreset {
  stiffness: number;
  damping: number;
  mass: number;
}

/** Curated spring presets, named by intent. */
export const SPRING = {
  /** Crisp, springy pop for badges, dots, numbers. */
  pop: { stiffness: 480, damping: 30, mass: 0.7 },
  /** Standard entrance: settled with a hint of life. */
  entrance: { stiffness: 320, damping: 26, mass: 0.9 },
  /** Odometer digit roll: mechanical, slightly under-damped. */
  odometer: { stiffness: 300, damping: 24, mass: 0.7 },
  /** Gauge needle / liquid level: weighty sweep with gentle overshoot. */
  needle: { stiffness: 150, damping: 17, mass: 1.1 },
  /** Velocity tilt: tracks fast, settles back to zero on release. */
  tilt: { stiffness: 220, damping: 20, mass: 0.6 },
  /** Soft settling for secondary springs. */
  soft: { stiffness: 190, damping: 24, mass: 0.8 },
} satisfies Record<string, SpringPreset>;

/** Signature entrance easing: fast start, settled stop. */
export const EASE: Easing = [0.22, 1, 0.36, 1];

/** Zero-duration transition — the reduced-motion fallback. */
export const INSTANT: Transition = { duration: 0 };

/** Clamp `value` into [min, max]. */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Map `value` from [inMin, inMax] to [outMin, outMax], clamped by default. */
export function mapRange(
  value: number,
  inMin: number,
  inMax: number,
  outMin: number,
  outMax: number,
  clampIt = true,
): number {
  const span = inMax - inMin || 1;
  const t = clampIt ? clamp((value - inMin) / span, 0, 1) : (value - inMin) / span;
  return outMin + t * (outMax - outMin);
}

/** Format a number with thousands separators and fixed decimals. */
export function formatNumber(value: number, decimals = 0): string {
  return value.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

/**
 * Build a closed sine-wave fill path for liquid fills.
 *
 * The wave runs from `x0` to `x1` around y = 0 (positive amplitude points up),
 * then closes down to `bottom` so the region under the crest is filled. Feed
 * this into a `<path>` and translate it vertically with a motion value to
 * raise / lower the liquid. Draw `x0` < 0 (e.g. -wavelength) so a rightward
 * translation never uncovers the left edge.
 */
export function wavePath(
  x0: number,
  x1: number,
  amplitude: number,
  wavelength: number,
  phase = 0,
  bottom = 160,
  steps = 64,
): string {
  const f = (n: number) => n.toFixed(2);
  const parts: string[] = [`M ${f(x0)} 0`];
  for (let i = 0; i <= steps; i++) {
    const x = x0 + ((x1 - x0) * i) / steps;
    const y = -amplitude * Math.sin((x / wavelength) * Math.PI * 2 + phase);
    parts.push(`L ${f(x)} ${f(y)}`);
  }
  parts.push(`L ${f(x1)} ${f(bottom)}`);
  parts.push(`L ${f(x0)} ${f(bottom)}`);
  parts.push("Z");
  return parts.join(" ");
}

/** Catmull-Rom smoothed cubic path through `points` (x,y pairs). */
export function smoothPath(points: Array<[number, number]>): string {
  if (points.length === 0) return "";
  if (points.length === 1) {
    return `M ${points[0][0].toFixed(2)} ${points[0][1].toFixed(2)}`;
  }
  const f = (n: number) => n.toFixed(2);
  const d: string[] = [`M ${f(points[0][0])} ${f(points[0][1])}`];
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d.push(
      `C ${f(c1x)} ${f(c1y)}, ${f(c2x)} ${f(c2y)}, ${f(p2[0])} ${f(p2[1])}`,
    );
  }
  return d.join(" ");
}

/** A classic heart in a 0..100 viewBox (used by LiquidHeart). */
export const HEART_PATH =
  "M50 88 C 50 88 12 62 12 38 C 12 24 22 14 36 14 C 43 14 48 17 50 23 " +
  "C 52 17 57 14 64 14 C 78 14 88 24 88 38 C 88 62 50 88 50 88 Z";
