"use client";

import { useEffect, useState } from "react";
import { OPD_REFRESH_INTERVAL_MS } from "@/lib/opdTime";

/** Deterministic clock seed shared by SSR and the client's first render. */
const SSR_CLOCK_SEED: Date = new Date(0);

/**
 * Hydration-safe wall-clock state that ticks every `intervalMs`
 * (default 60 s). The initial value is a fixed epoch seed so the SSR HTML
 * and the client's first render are byte-identical; the real current time
 * is adopted only inside `useEffect` after mount.
 *
 * @param intervalMs Refresh period in milliseconds (defaults to
 * `OPD_REFRESH_INTERVAL_MS`).
 * @returns The current `Date`, updated on the interval.
 */
export function useIstClock(
  intervalMs: number = OPD_REFRESH_INTERVAL_MS,
): Date {
  const [now, setNow] = useState<Date>(SSR_CLOCK_SEED);

  useEffect(() => {
    const tick = () => setNow(new Date());
    tick();
    const id = window.setInterval(tick, intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);

  return now;
}
