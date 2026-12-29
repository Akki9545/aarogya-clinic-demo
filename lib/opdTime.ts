/**
 * Hydration-safe IST OPD schedule utilities for the Smart Live Queue
 * fallback at Aarogya Dental & Implant Studio.
 *
 * Every function takes an explicit `now: Date` argument so components can
 * memoize results deterministically and SSR/prerender output never
 * diverges from the client. Pair with `QueueScheduleSettings` from
 * `lib/clinicStore`.
 */

import type { OpdOverrideMode, QueueScheduleSettings } from "@/lib/clinicStore";

/** Fixed Indian Standard Time zone identifier (UTC+05:30, no DST). */
export const IST_TIMEZONE = "Asia/Kolkata";

/** Recommended wall-clock refresh interval (ms) for the live OPD check. */
export const OPD_REFRESH_INTERVAL_MS = 60_000;

/** Custom window event dispatched when the header schedule pill BOOK CTA is clicked. */
export const OPD_BOOK_INTENT_EVENT = "aarogya:opd-book-intent";

/** IST wall-clock fields for one moment. */
export interface IstClockParts {
  /** Hour of day, 0-23, in IST. */
  hour: number;
  /** Minute of hour, 0-59, in IST. */
  minute: number;
  /** Weekday index, 0=Sun ... 6=Sat, in IST. */
  weekday: number;
}

/** Evaluated OPD phase powering the header pill and booking pre-selection. */
export type OpdPhase =
  | "open"
  | "pre_open"
  | "break"
  | "after_hours"
  | "weekly_off"
  | "force_open"
  | "force_closed";

/** Visual accent tone for schedule-banner pills (null when live queue is shown). */
export type OpdBannerTone = "upcoming" | "break" | "closed";

/** Booking day target pre-selected when clicking the header BOOK CTA. */
export type OpdBookingTarget = "today" | "next_open_day";

/** Event payload carried by `OPD_BOOK_INTENT_EVENT`. */
export interface OpdBookIntentDetail {
  /** Target day to pre-select in `#book`. */
  target: OpdBookingTarget;
  /** Preferred slot period (`"Evening"` during midday break). */
  preferredPeriod: "Morning" | "Evening" | null;
}

/** Result of one Smart Live Queue evaluation for a given moment. */
export interface OpdQueueSnapshot {
  /** Active override mode resolved from schedule settings. */
  overrideMode: OpdOverrideMode;
  /** Evaluated phase for the given moment and schedule. */
  phase: OpdPhase;
  /** Whether the automatic IST schedule is active. */
  autoFallback: boolean;
  /** True when the live waiting-room queue pill should be displayed. */
  isLiveQueueActive: boolean;
  /** True when a schedule status pill with BOOK CTA should replace the live queue. */
  showsScheduleBanner: boolean;
  /** Concise single-line label for the header banner (360px safe), or null when open. */
  bannerLabel: string | null;
  /** Visual semantic tone for the banner pill, or null when live queue is shown. */
  bannerTone: OpdBannerTone | null;
  /** True when the clinic is done for the day, on weekly off, or force-closed. */
  isClosed: boolean;
  /** True when a morning/evening OPD session is live or force-open is active. */
  isOpen: boolean;
  /** Which booking date `#book` should pre-select by default. */
  bookingTarget: OpdBookingTarget;
  /** Preferred slot session for `#book` (`"Evening"` during midday break). */
  preferredPeriod: "Morning" | "Evening" | null;
  /** Epoch ms (UTC) the snapshot was computed from. */
  atEpochMs: number;
}

/** Short en-US weekday names indexed by 0=Sun ... 6=Sat. */
const WEEKDAY_SHORT: readonly string[] = [
  "Sun",
  "Mon",
  "Tue",
  "Wed",
  "Thu",
  "Fri",
  "Sat",
];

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
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(value);
  if (!match) return null;
  return Number.parseInt(match[1], 10) * 60 + Number.parseInt(match[2], 10);
}

/** Format a 24h "HH:MM" time string into concise 12-hour format (e.g. "10:00 AM"). */
export function formatTime12h(hhmm: string): string {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(hhmm.trim());
  if (!match) return hhmm;
  const hour24 = Number.parseInt(match[1], 10);
  const minute = match[2];
  const suffix = hour24 >= 12 ? "PM" : "AM";
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${hour12}:${minute} ${suffix}`;
}

/** Resolve the effective 3-way override mode, honoring legacy `autoOpdSchedule`. */
function resolveOverrideMode(schedule: QueueScheduleSettings): OpdOverrideMode {
  if (
    schedule.overrideMode === "auto" ||
    schedule.overrideMode === "force_open" ||
    schedule.overrideMode === "force_closed"
  ) {
    return schedule.overrideMode;
  }
  return schedule.autoOpdSchedule ? "auto" : "force_open";
}

/** Build the normalized set of closed weekday indices (0=Sun ... 6=Sat). */
function buildClosedDaySet(closedDays: readonly number[]): Set<number> {
  return new Set(closedDays.map((day) => ((day % 7) + 7) % 7));
}

/** Build ordered valid morning/evening OPD sessions for an open working day. */
function getOrderedSessions(schedule: QueueScheduleSettings): Array<{
  period: "Morning" | "Evening";
  start: number;
  end: number;
  startLabel: string;
}> {
  const morningStart = parseMinutes(schedule.morningStart);
  const morningEnd = parseMinutes(schedule.morningEnd);
  const eveningStart = parseMinutes(schedule.eveningStart);
  const eveningEnd = parseMinutes(schedule.eveningEnd);

  const sessions: Array<{
    period: "Morning" | "Evening";
    start: number;
    end: number;
    startLabel: string;
  }> = [];

  if (morningStart !== null && morningEnd !== null && morningStart < morningEnd) {
    sessions.push({
      period: "Morning",
      start: morningStart,
      end: morningEnd,
      startLabel: formatTime12h(schedule.morningStart),
    });
  }
  if (eveningStart !== null && eveningEnd !== null && eveningStart < eveningEnd) {
    sessions.push({
      period: "Evening",
      start: eveningStart,
      end: eveningEnd,
      startLabel: formatTime12h(schedule.eveningStart),
    });
  }

  sessions.sort((a, b) => a.start - b.start);
  return sessions;
}

/** Compute after-hours / force-closed banner label and booking target. */
function buildClosedBanner(
  closedDays: readonly number[],
  now: Date,
): { bannerLabel: string; bookingTarget: OpdBookingTarget } {
  const closedSet = buildClosedDaySet(closedDays);
  if (closedSet.size >= 7) {
    return { bannerLabel: "Clinic Closed", bookingTarget: "today" };
  }

  const todayWeekday = getIstClock(now)?.weekday ?? now.getDay();
  const nextWeekday = findNextOpenDay(closedDays, now);
  const daysAhead = (nextWeekday - todayWeekday + 7) % 7 || 7;
  const bannerLabel =
    daysAhead === 1
      ? "Clinic Closed • Book Tomorrow"
      : `Clinic Closed • Opens ${WEEKDAY_SHORT[nextWeekday] ?? "Soon"}`;
  return { bannerLabel, bookingTarget: "next_open_day" };
}

/**
 * Evaluate the Smart Live Queue & IST Auto-OPD state for a given moment.
 * Respects the explicit 3-way `overrideMode` (`auto` | `force_open` |
 * `force_closed`) and differentiates pre-open, midday break, open,
 * after-hours, and weekly-off phases on open vs closed days.
 */
export function evaluateOpdQueue(
  schedule: QueueScheduleSettings,
  now: Date,
): OpdQueueSnapshot {
  const atEpochMs = now.getTime();
  const overrideMode = resolveOverrideMode(schedule);

  if (overrideMode === "force_open") {
    return {
      overrideMode,
      phase: "force_open",
      autoFallback: false,
      isLiveQueueActive: true,
      showsScheduleBanner: false,
      bannerLabel: null,
      bannerTone: null,
      isClosed: false,
      isOpen: true,
      bookingTarget: "today",
      preferredPeriod: null,
      atEpochMs,
    };
  }

  if (overrideMode === "force_closed") {
    const { bannerLabel, bookingTarget } = buildClosedBanner(
      schedule.closedDays,
      now,
    );
    return {
      overrideMode,
      phase: "force_closed",
      autoFallback: false,
      isLiveQueueActive: false,
      showsScheduleBanner: true,
      bannerLabel,
      bannerTone: "closed",
      isClosed: true,
      isOpen: false,
      bookingTarget,
      preferredPeriod: "Morning",
      atEpochMs,
    };
  }

  const clock = getIstClock(now);
  const closedSet = buildClosedDaySet(schedule.closedDays);
  const sessions = getOrderedSessions(schedule);

  if (!clock) {
    return {
      overrideMode,
      phase: "open",
      autoFallback: true,
      isLiveQueueActive: true,
      showsScheduleBanner: false,
      bannerLabel: null,
      bannerTone: null,
      isClosed: false,
      isOpen: true,
      bookingTarget: "today",
      preferredPeriod: null,
      atEpochMs,
    };
  }

  // Configured weekly off day.
  if (closedSet.has(clock.weekday)) {
    if (closedSet.size >= 7) {
      return {
        overrideMode,
        phase: "weekly_off",
        autoFallback: true,
        isLiveQueueActive: false,
        showsScheduleBanner: true,
        bannerLabel: "Closed Today",
        bannerTone: "closed",
        isClosed: true,
        isOpen: false,
        bookingTarget: "today",
        preferredPeriod: null,
        atEpochMs,
      };
    }

    const nextWeekday = findNextOpenDay(schedule.closedDays, now);
    const nextDayShort = WEEKDAY_SHORT[nextWeekday] ?? "Mon";
    const openTime =
      sessions[0]?.startLabel ?? formatTime12h(schedule.morningStart);

    return {
      overrideMode,
      phase: "weekly_off",
      autoFallback: true,
      isLiveQueueActive: false,
      showsScheduleBanner: true,
      bannerLabel: `Closed Today • Opens ${nextDayShort} ${openTime}`,
      bannerTone: "closed",
      isClosed: true,
      isOpen: false,
      bookingTarget: "next_open_day",
      preferredPeriod: sessions[0]?.period ?? "Morning",
      atEpochMs,
    };
  }

  // Working day with no valid OPD windows configured falls back to closed.
  if (sessions.length === 0) {
    const { bannerLabel, bookingTarget } = buildClosedBanner(
      schedule.closedDays,
      now,
    );
    return {
      overrideMode,
      phase: "after_hours",
      autoFallback: true,
      isLiveQueueActive: false,
      showsScheduleBanner: true,
      bannerLabel,
      bannerTone: "closed",
      isClosed: true,
      isOpen: false,
      bookingTarget,
      preferredPeriod: "Morning",
      atEpochMs,
    };
  }

  const minutes = clock.hour * 60 + clock.minute;
  const activeSession = sessions.find(
    (session) => minutes >= session.start && minutes < session.end,
  );
  if (activeSession) {
    return {
      overrideMode,
      phase: "open",
      autoFallback: true,
      isLiveQueueActive: true,
      showsScheduleBanner: false,
      bannerLabel: null,
      bannerTone: null,
      isClosed: false,
      isOpen: true,
      bookingTarget: "today",
      preferredPeriod: activeSession.period,
      atEpochMs,
    };
  }

  // Before today's first opening time -> pre-select Today.
  if (minutes < sessions[0].start) {
    return {
      overrideMode,
      phase: "pre_open",
      autoFallback: true,
      isLiveQueueActive: false,
      showsScheduleBanner: true,
      bannerLabel: `Opens Today • ${sessions[0].startLabel}`,
      bannerTone: "upcoming",
      isClosed: false,
      isOpen: false,
      bookingTarget: "today",
      preferredPeriod: sessions[0].period,
      atEpochMs,
    };
  }

  // Between morning and evening OPD sessions -> pre-select Today (evening slots).
  const nextSessionToday = sessions.find((session) => minutes < session.start);
  if (nextSessionToday) {
    return {
      overrideMode,
      phase: "break",
      autoFallback: true,
      isLiveQueueActive: false,
      showsScheduleBanner: true,
      bannerLabel: `Break • Opens Today ${nextSessionToday.startLabel}`,
      bannerTone: "break",
      isClosed: false,
      isOpen: false,
      bookingTarget: "today",
      preferredPeriod: nextSessionToday.period,
      atEpochMs,
    };
  }

  // After today's final closing time -> pre-select next open day.
  const { bannerLabel, bookingTarget } = buildClosedBanner(
    schedule.closedDays,
    now,
  );
  return {
    overrideMode,
    phase: "after_hours",
    autoFallback: true,
    isLiveQueueActive: false,
    showsScheduleBanner: true,
    bannerLabel,
    bannerTone: "closed",
    isClosed: true,
    isOpen: false,
    bookingTarget,
    preferredPeriod: sessions[0].period,
    atEpochMs,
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
