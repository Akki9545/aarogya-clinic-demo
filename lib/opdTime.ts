/**
 * Hydration-safe IST OPD schedule utilities for the Smart Live Queue
 * fallback at Aarogya Dental & Implant Studio.
 *
 * Every function takes an explicit `now: Date` argument so components can
 * memoize results deterministically and SSR/prerender output never
 * diverges from the client. Pair with `QueueScheduleSettings` from
 * `lib/clinicStore`.
 */

import type { QueueScheduleSettings } from "@/lib/clinicStore";

/** Fixed Indian Standard Time zone identifier (UTC+05:30, no DST). */
export const IST_TIMEZONE = "Asia/Kolkata";

/** Recommended wall-clock refresh interval (ms) for the live OPD check. */
export const OPD_REFRESH_INTERVAL_MS = 60_000;

/** IST wall-clock fields for one moment. */
export interface IstClockParts {
  /** Hour of day, 0-23, in IST. */
  hour: number;
  /** Minute of hour, 0-59, in IST. */
  minute: number;
  /** Weekday index, 0=Sun ... 6=Sat, in IST. */
  weekday: number;
}

/** Result of one Smart Live Queue evaluation for a given moment. */
export interface OpdQueueSnapshot {
  /** Whether the automatic OPD fallback engages at all. */
  autoFallback: boolean;
  /** True when auto schedule is on and the clinic is closed right now. */
  isClosed: boolean;
  /** True when auto schedule is on and a morning/evening OPD is live. */
  isOpen: boolean;
  /** Epoch ms (UTC) the snapshot was computed from. */
  atEpochMs: number;
}

/** Short en-US weekday label to 0=Sun ... 6=Sat index. */
const WEEKDAY_INDEX: Record<string, number> = {
  Sun: 0,
  Mon: 1,
  Tue: 2,
  Wed: 3,
  Thu: 4,
  Fri: 5,
  Sat: 6,
};

/**
 * Read the IST wall-clock fields for `now`. Pure and deterministic: Intl
 * with a fixed timezone when available, otherwise the fixed UTC+05:30
 * offset trick (adding 5.5h to the epoch and reading UTC fields yields the
 * IST calendar fields).
 */
export function getIstClock(now: Date): IstClockParts | null {
  const timestamp = now.getTime();
  if (!Number.isFinite(timestamp)) return null;

  try {
    const formatter = new Intl.DateTimeFormat("en-US", {
      timeZone: IST_TIMEZONE,
      hour: "numeric",
      minute: "numeric",
      weekday: "short",
      hour12: false,
    });
    let hour = 0;
    let minute = 0;
    let weekday = 0;
    for (const part of formatter.formatToParts(now)) {
      if (part.type === "hour") {
        hour = Number.parseInt(part.value, 10);
      } else if (part.type === "minute") {
        minute = Number.parseInt(part.value, 10);
      } else if (part.type === "weekday") {
        weekday = WEEKDAY_INDEX[part.value] ?? 0;
      }
    }
    if (hour === 24) hour = 0; // ICU hour12:false midnight quirk
    return { hour, minute: minute % 60, weekday };
  } catch {
    const shifted = new Date(timestamp + 5.5 * 3600 * 1000);
    return {
      hour: shifted.getUTCHours(),
      minute: shifted.getUTCMinutes(),
      weekday: shifted.getUTCDay(),
    };
  }
}

/** Parse 24h "HH:MM" into minutes-from-midnight, or null when malformed. */
function parseMinutes(value: string): number | null {
  const match = /^([01]\d|2[0-3]):[0-5]\d$/.exec(value);
  if (!match) return null;
  return Number.parseInt(match[1], 10) * 60 + Number.parseInt(match[2], 10);
}

/**
 * Evaluate whether the automatic OPD fallback engages right now.
 * `isClosed` is true when auto schedule is on AND (today is a configured
 * closed day, or the IST clock sits outside both morning and evening OPD
 * windows, inclusive of start and exclusive of end).
 */
export function evaluateOpdQueue(
  schedule: QueueScheduleSettings,
  now: Date,
): OpdQueueSnapshot {
  const autoFallback = schedule.autoOpdSchedule;
  let isClosed = false;

  if (autoFallback) {
    const clock = getIstClock(now);
    if (clock && schedule.closedDays.includes(clock.weekday)) {
      isClosed = true;
    } else if (clock) {
      const minutes = clock.hour * 60 + clock.minute;
      const morningStart = parseMinutes(schedule.morningStart);
      const morningEnd = parseMinutes(schedule.morningEnd);
      const eveningStart = parseMinutes(schedule.eveningStart);
      const eveningEnd = parseMinutes(schedule.eveningEnd);

      const inMorning =
        morningStart !== null &&
        morningEnd !== null &&
        minutes >= morningStart &&
        minutes < morningEnd;
      const inEvening =
        eveningStart !== null &&
        eveningEnd !== null &&
        minutes >= eveningStart &&
        minutes < eveningEnd;
      isClosed = !(inMorning || inEvening);
    }
  }

  return {
    autoFallback,
    isClosed,
    isOpen: autoFallback && !isClosed,
    atEpochMs: now.getTime(),
  };
}

/**
 * Find the first weekday index (0=Sun ... 6=Sat, strictly after today's IST
 * day) that is NOT in `closedDays`, scanning at most 7 days ahead. Returns
 * 0 (Sunday) only when the entire week is marked closed.
 */
export function findNextOpenDay(
  closedDays: readonly number[],
  now: Date,
): number {
  const closed = new Set(
    closedDays.map((day) => (((day % 7) + 7) % 7)),
  );
  const today = getIstClock(now)?.weekday ?? now.getDay();

  for (let offset = 1; offset <= 7; offset += 1) {
    const candidate = (today + offset) % 7;
    if (!closed.has(candidate)) return candidate;
  }
  return 0;
}

/**
 * Human label for the next open booking day: "Tomorrow" when it is the
 * following IST day, otherwise "Mon, 29 Dec" style (IST calendar date).
 */
export function nextOpenDateLabel(
  closedDays: readonly number[],
  now: Date,
): string {
  const targetWeekday = findNextOpenDay(closedDays, now);
  const todayWeekday = getIstClock(now)?.weekday ?? now.getDay();
  const daysAhead = ((targetWeekday - todayWeekday + 7) % 7) || 7;
  const targetDate = new Date(now.getTime() + daysAhead * 86_400_000);

  if (daysAhead === 1) return "Tomorrow";

  try {
    const formatter = new Intl.DateTimeFormat("en-US", {
      timeZone: IST_TIMEZONE,
      weekday: "short",
      day: "numeric",
      month: "short",
    });
    const parts = formatter.formatToParts(targetDate);
    const weekday = parts.find((p) => p.type === "weekday")?.value ?? "";
    const day = parts.find((p) => p.type === "day")?.value ?? "";
    const month = parts.find((p) => p.type === "month")?.value ?? "";
    return `${weekday}, ${day} ${month}`;
  } catch {
    const shifted = new Date(targetDate.getTime() + 5.5 * 3600 * 1000);
    const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    const months = [
      "Jan", "Feb", "Mar", "Apr", "May", "Jun",
      "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
    ];
    return `${weekdays[shifted.getUTCDay()]}, ${shifted.getUTCDate()} ${
      months[shifted.getUTCMonth()]
    }`;
  }
}
