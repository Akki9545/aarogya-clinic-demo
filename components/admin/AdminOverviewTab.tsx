"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  ArrowRight,
  Ban,
  CalendarCheck2,
  CalendarClock,
  CheckCircle2,
  Clock,
  Gauge,
  IndianRupee,
  Megaphone,
  Minus,
  Plus,
  Radio,
  Users,
  type LucideIcon,
} from "lucide-react";
import { useMemo } from "react";
import { useClinicStore } from "@/components/ClinicStoreProvider";
import { PulseBars } from "@/components/MotionPrimitives";
import { useTheme } from "@/components/ThemeProvider";
import {
  OPD_OVERRIDE_MODES,
  QUEUE_PRESETS,
  QUEUE_PRESET_IDS,
  QUEUE_STATUS_PRESETS,
  formatLiveQueueText,
  getQueueTone,
  STORE_LIMITS,
  type OpdOverrideMode,
  type QueuePresetId,
} from "@/lib/clinicStore";
import { INSTANT, SPRING } from "@/lib/motion";
import { evaluateOpdQueue } from "@/lib/opdTime";
import { useIstClock } from "@/lib/useIstClock";
import { formatFeeINR } from "@/lib/rates";

/** Props for the Admin Console Overview & Live Queue Control tab. */
export interface AdminOverviewTabProps {
  /** Callback to switch directly to the Appointments tab. */
  onOpenAppointments: () => void;
}

const WAIT_PRESETS = [0, 10, 20, 30, 45] as const;

const PRESET_ICONS: Record<QueuePresetId, LucideIcon> = {
  free: Activity,
  normal: Users,
  busy: Gauge,
};

const OPD_MODE_OPTIONS: ReadonlyArray<{
  value: OpdOverrideMode;
  label: string;
  description: string;
  icon: LucideIcon;
  gradient: string;
  glow: string;
}> = [
  {
    value: "auto",
    label: "Auto (IST Schedule)",
    description:
      "Follows your configured IST timings and weekly off days automatically.",
    icon: CalendarClock,
    gradient: "var(--grad-brand)",
    glow: "0 8px 20px -8px rgba(14, 165, 233, 0.55)",
  },
  {
    value: "force_open",
    label: "Force Open (Live Queue)",
    description:
      "Overrides closed hours immediately so the live queue can be demoed or extended anytime.",
    icon: Radio,
    gradient: "var(--grad-emerald)",
    glow: "0 8px 20px -8px rgba(16, 185, 129, 0.55)",
  },
  {
    value: "force_closed",
    label: "Force Closed",
    description:
      "Immediately marks the clinic closed on the main site for emergencies or holidays.",
    icon: Ban,
    gradient: "linear-gradient(135deg, #F43F5E 0%, #E11D48 100%)",
    glow: "0 8px 20px -8px rgba(244, 63, 94, 0.55)",
  },
];

/**
 * Admin Overview tab: tactile big `- / +` steppers for live waiting patients
 * and estimated wait time, instant queue status preset selector, today's KPI
 * summary cards, and live website queue preview pill.
 */
export function AdminOverviewTab({
  onOpenAppointments,
}: AdminOverviewTabProps) {
  const { isLight } = useTheme();
  const {
    liveQueue,
    profile,
    appointments,
    queueSchedule,
    updateLiveQueue,
    updateProfile,
    updateQueueSchedule,
    applyQueuePreset,
  } = useClinicStore();
  const reduced = useReducedMotion() === true;

  const istNow = useIstClock();
  const opdSnapshot = useMemo(
    () => evaluateOpdQueue(queueSchedule, istNow),
    [queueSchedule, istNow],
  );

  const activePresetId = QUEUE_PRESET_IDS.find(
    (id) =>
      QUEUE_PRESETS[id].patch.statusLabel === liveQueue.statusLabel &&
      QUEUE_PRESETS[id].patch.waitingPatients === liveQueue.waitingPatients,
  );

  const activeOverrideMode = opdSnapshot.overrideMode;
  const activeModeOption =
    OPD_MODE_OPTIONS.find((item) => item.value === activeOverrideMode) ??
    OPD_MODE_OPTIONS[0];
  const showsScheduleBanner =
    opdSnapshot.showsScheduleBanner && Boolean(opdSnapshot.bannerLabel);
  const queueTone = showsScheduleBanner
    ? opdSnapshot.bannerTone === "upcoming"
      ? "upcoming"
      : opdSnapshot.bannerTone === "break"
        ? "busy"
        : "closed"
    : getQueueTone(liveQueue.statusLabel);
  const queueText =
    showsScheduleBanner && opdSnapshot.bannerLabel
      ? opdSnapshot.bannerLabel
      : formatLiveQueueText(liveQueue);

  const pulseAccent =
    queueTone === "closed"
      ? isLight
        ? "#E11D48"
        : "#FB7185"
      : queueTone === "busy"
        ? isLight
          ? "#D97706"
          : "#FBBF24"
        : queueTone === "upcoming"
          ? isLight
            ? "#0284C7"
            : "#38BDF8"
          : isLight
            ? "#059669"
            : "#10B981";

  const statusBadge =
    opdSnapshot.phase === "force_open"
      ? {
          label: "Forced Open",
          bg: "var(--cat-rest-bg)",
          color: isLight ? "#047857" : "#6EE7B7",
        }
      : opdSnapshot.phase === "force_closed"
        ? {
            label: "Forced Closed",
            bg: "rgba(244, 63, 94, 0.14)",
            color: isLight ? "#E11D48" : "#FB7185",
          }
        : opdSnapshot.phase === "pre_open"
          ? {
              label: "Auto • Pre-Open",
              bg: "var(--cat-diag-bg)",
              color: "var(--cat-diag-text)",
            }
          : opdSnapshot.phase === "break"
            ? {
                label: "Auto • Break",
                bg: isLight
                  ? "rgba(245, 158, 11, 0.14)"
                  : "rgba(245, 158, 11, 0.18)",
                color: isLight ? "#B45309" : "#FBBF24",
              }
            : opdSnapshot.phase === "weekly_off"
              ? {
                  label: "Auto • Weekly Off",
                  bg: "rgba(244, 63, 94, 0.14)",
                  color: isLight ? "#E11D48" : "#FB7185",
                }
              : opdSnapshot.phase === "after_hours"
                ? {
                    label: "Auto • Closed",
                    bg: "rgba(244, 63, 94, 0.14)",
                    color: isLight ? "#E11D48" : "#FB7185",
                  }
                : {
                    label: "Auto • Live",
                    bg: "var(--cat-rest-bg)",
                    color: isLight ? "#047857" : "#6EE7B7",
                  };

  const kpis = useMemo(() => {
    let confirmed = 0;
    let pending = 0;
    let revenue = 0;

    for (const apt of appointments) {
      if (apt.status === "Confirmed") confirmed += 1;
      if (apt.status === "Pending") pending += 1;
      if (apt.status !== "Cancelled") revenue += apt.estimatedFee;
    }

    return {
      total: appointments.length,
      confirmed,
      pending,
      revenue,
    };
  }, [appointments]);

  const recentAppointments = useMemo(
    () => appointments.slice(0, 4),
    [appointments],
  );

  const stepBtnClass =
    "spatial-focus grid h-14 w-14 shrink-0 cursor-pointer place-items-center rounded-2xl transition-opacity disabled:cursor-not-allowed disabled:opacity-35 sm:h-16 sm:w-16";

  return (
    <div className="flex flex-col gap-5">
      {/* Live Website Preview Strip */}
      <div className="glass-1 flex flex-col gap-3 rounded-[22px] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex items-center gap-2">
            <Radio
              size={14}
              strokeWidth={2.2}
              style={{ color: pulseAccent }}
              aria-hidden="true"
            />
            <span
              className="font-mono text-[10px] font-bold uppercase tracking-[0.14em]"
              style={{ color: "var(--text-tertiary)" }}
            >
              Live Patient Header Preview
            </span>
          </div>
          <p
            className="text-xs leading-relaxed sm:text-[13px]"
            style={{ color: "var(--text-secondary)" }}
          >
            Changes below sync instantly to the open clinic website tab via
            local storage broadcast.
          </p>
        </div>

        <div
          className="glass-queue inline-flex w-fit max-w-full items-center gap-2.5 rounded-full px-4 py-2"
          style={
            queueTone === "closed"
              ? {
                  backgroundColor: isLight
                    ? "rgba(244,63,94,0.12)"
                    : "rgba(244,63,94,0.18)",
                  borderTopColor: isLight
                    ? "rgba(255,255,255,0.9)"
                    : "rgba(251,113,133,0.42)",
                }
              : queueTone === "busy"
                ? {
                    backgroundColor: isLight
                      ? "rgba(245,158,11,0.13)"
                      : "rgba(245,158,11,0.18)",
                    borderTopColor: isLight
                      ? "rgba(255,255,255,0.9)"
                      : "rgba(251,191,36,0.42)",
                  }
                : queueTone === "upcoming"
                  ? {
                      backgroundColor: isLight
                        ? "rgba(14,165,233,0.12)"
                        : "rgba(14,165,233,0.18)",
                      borderTopColor: isLight
                        ? "rgba(255,255,255,0.92)"
                        : "rgba(56,189,248,0.42)",
                    }
                  : undefined
          }
          role="status"
          aria-live="polite"
        >
          {showsScheduleBanner ? (
            <span
              className="grid h-4 w-4 shrink-0 place-items-center"
              style={{ color: pulseAccent }}
              aria-hidden="true"
            >
              <Clock size={14} strokeWidth={2.2} />
            </span>
          ) : (
            <PulseBars
              active={queueTone === "open"}
              level={queueTone === "busy" ? 0.56 : 0.84}
              height={14}
              bars={5}
              accent={pulseAccent}
              className="w-9 shrink-0"
            />
          )}
          <span
            className="truncate font-mono text-xs font-semibold tabular-nums"
            style={{ color: "var(--text-primary)" }}
          >
            {queueText}
          </span>
          {showsScheduleBanner ? (
            <span
              className="shrink-0 font-mono text-[10px] font-bold uppercase tracking-[0.08em]"
              style={{ color: pulseAccent }}
              aria-hidden="true"
            >
              Book
            </span>
          ) : null}
        </div>
      </div>

      {/* Summary KPI Grid */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <article className="glass-1 flex min-w-0 flex-col justify-between gap-3 rounded-[20px] p-4">
          <div className="flex items-center justify-between gap-2">
            <span
              className="text-xs font-semibold"
              style={{ color: "var(--text-secondary)" }}
            >
              Total Appointments
            </span>
            <span
              className="grid h-8 w-8 shrink-0 place-items-center rounded-xl"
              style={{
                backgroundColor: "var(--cat-diag-bg)",
                color: "var(--cat-diag-text)",
              }}
              aria-hidden="true"
            >
              <CalendarCheck2 size={16} strokeWidth={2.1} />
            </span>
          </div>
          <p
            className="font-mono text-2xl font-bold leading-none tabular-nums sm:text-[30px]"
            style={{ color: "var(--text-primary)" }}
          >
            {kpis.total}
          </p>
        </article>

        <article className="glass-1 flex min-w-0 flex-col justify-between gap-3 rounded-[20px] p-4">
          <div className="flex items-center justify-between gap-2">
            <span
              className="text-xs font-semibold"
              style={{ color: "var(--text-secondary)" }}
            >
              Confirmed
            </span>
            <span
              className="grid h-8 w-8 shrink-0 place-items-center rounded-xl"
              style={{
                backgroundColor: "var(--cat-rest-bg)",
                color: "var(--cat-rest-text)",
              }}
              aria-hidden="true"
            >
              <CheckCircle2 size={16} strokeWidth={2.1} />
            </span>
          </div>
          <p
            className="font-mono text-2xl font-bold leading-none tabular-nums sm:text-[30px]"
            style={{ color: isLight ? "#047857" : "#34D399" }}
          >
            {kpis.confirmed}
          </p>
        </article>

        <article className="glass-1 flex min-w-0 flex-col justify-between gap-3 rounded-[20px] p-4">
          <div className="flex items-center justify-between gap-2">
            <span
              className="text-xs font-semibold"
              style={{ color: "var(--text-secondary)" }}
            >
              Pending
            </span>
            <span
              className="grid h-8 w-8 shrink-0 place-items-center rounded-xl"
              style={{
                backgroundColor: isLight
                  ? "rgba(245, 158, 11, 0.14)"
                  : "rgba(245, 158, 11, 0.18)",
                color: isLight ? "#B45309" : "#FBBF24",
              }}
              aria-hidden="true"
            >
              <Clock size={16} strokeWidth={2.1} />
            </span>
          </div>
          <p
            className="font-mono text-2xl font-bold leading-none tabular-nums sm:text-[30px]"
            style={{ color: isLight ? "#B45309" : "#FBBF24" }}
          >
            {kpis.pending}
          </p>
        </article>

        <article className="glass-1 flex min-w-0 flex-col justify-between gap-3 rounded-[20px] p-4">
          <div className="flex items-center justify-between gap-2">
            <span
              className="text-xs font-semibold"
              style={{ color: "var(--text-secondary)" }}
            >
              Est. Revenue
            </span>
            <span
              className="grid h-8 w-8 shrink-0 place-items-center rounded-xl"
              style={{
                backgroundColor: "var(--cat-imp-bg)",
                color: "var(--cat-imp-text)",
              }}
              aria-hidden="true"
            >
              <IndianRupee size={16} strokeWidth={2.1} />
            </span>
          </div>
          <p
            className="truncate font-mono text-xl font-bold leading-none tabular-nums sm:text-[26px]"
            style={{ color: "var(--accent-indigo)" }}
          >
            {formatFeeINR(kpis.revenue)}
          </p>
        </article>
      </div>

      {/* Live Queue & OPD Schedule Card with Explicit 3-Way Status Override */}
      <section
        aria-labelledby="opd-schedule-card-heading"
        className="glass-1 flex flex-col gap-4 rounded-[22px] p-4 sm:p-5"
      >
        {/* Top Row: Title + Effective Live Status Badge */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <span
              className="grid h-9 w-9 shrink-0 place-items-center rounded-xl"
              style={{
                backgroundColor: "var(--cat-diag-bg)",
                color: "var(--cat-diag-text)",
              }}
              aria-hidden="true"
            >
              <CalendarClock size={17} strokeWidth={2.1} />
            </span>
            <div>
              <h2
                id="opd-schedule-card-heading"
                className="text-[15px] font-bold tracking-[-0.01em]"
                style={{ color: "var(--text-primary)" }}
              >
                Live Queue &amp; OPD Schedule
              </h2>
              <p
                className="text-xs"
                style={{ color: "var(--text-secondary)" }}
              >
                Override IST hours instantly for demos, extended OPD, or holidays
              </p>
            </div>
          </div>

          <span
            className="shrink-0 rounded-full px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.08em]"
            style={{
              backgroundColor: statusBadge.bg,
              color: statusBadge.color,
            }}
          >
            {statusBadge.label}
          </span>
        </div>

        {/* 3-Way Segmented Control */}
        <div className="flex flex-col gap-2">
          <div
            role="radiogroup"
            aria-label="OPD schedule override mode"
            className="grid grid-cols-1 gap-1.5 rounded-2xl p-1.5 sm:grid-cols-3"
            style={{
              backgroundColor: "var(--surface-inset-bg)",
              boxShadow: "var(--surface-inset-shadow)",
            }}
          >
            {OPD_OVERRIDE_MODES.map((modeKey) => {
              const option =
                OPD_MODE_OPTIONS.find((item) => item.value === modeKey) ??
                OPD_MODE_OPTIONS[0];
              const Icon = option.icon;
              const active = activeOverrideMode === modeKey;
              return (
                <motion.button
                  key={modeKey}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => updateQueueSchedule({ overrideMode: modeKey })}
                  whileTap={reduced ? undefined : { scale: 0.98 }}
                  transition={SPRING.pop}
                  className="spatial-focus relative flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-xl px-3 py-2 text-center transition-colors"
                  style={{
                    color: active ? "#FFFFFF" : "var(--text-secondary)",
                  }}
                >
                  {active ? (
                    <motion.span
                      layoutId="admin-opd-override-pill"
                      transition={reduced ? INSTANT : SPRING.entrance}
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 rounded-xl"
                      style={{
                        background: option.gradient,
                        boxShadow: option.glow,
                      }}
                    />
                  ) : null}
                  <Icon
                    size={15}
                    strokeWidth={2.2}
                    className="relative z-10 shrink-0"
                    aria-hidden="true"
                  />
                  <span className="relative z-10 text-xs font-bold leading-tight">
                    {option.label}
                  </span>
                </motion.button>
              );
            })}
          </div>
          <p
            className="text-xs leading-relaxed"
            style={{ color: "var(--text-secondary)" }}
          >
            {activeModeOption.description}
          </p>
        </div>

        {/* One-Tap Live Queue Presets */}
        <div
          className="flex flex-col gap-2.5 pt-3.5 sm:flex-row sm:items-center sm:justify-between"
          style={{ borderTop: "1px solid var(--surface-hairline)" }}
        >
          <div className="flex flex-col gap-0.5">
            <div className="flex items-center gap-2">
              <Gauge
                size={14}
                strokeWidth={2.1}
                style={{ color: "var(--cat-diag-text)" }}
                aria-hidden="true"
              />
              <h3
                id="queue-presets-heading"
                className="text-xs font-bold uppercase tracking-[0.08em]"
                style={{ color: "var(--text-primary)" }}
              >
                Smart Live Queue Presets
              </h3>
            </div>
            <p className="text-[11px]" style={{ color: "var(--text-tertiary)" }}>
              {activeOverrideMode === "force_closed"
                ? "Queue counts stay saved and reappear once switched back to Open or Auto."
                : "Apply realistic waiting-room counts and wait times in one tap."}
            </p>
          </div>

          <div
            role="radiogroup"
            aria-label="Apply one-tap queue presets"
            className="grid grid-cols-3 gap-1.5 sm:w-[270px] sm:shrink-0"
          >
            {QUEUE_PRESET_IDS.map((presetId) => {
              const preset = QUEUE_PRESETS[presetId];
              const Icon = PRESET_ICONS[presetId];
              const active = activePresetId === presetId;
              return (
                <motion.button
                  key={presetId}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => applyQueuePreset(presetId)}
                  whileTap={reduced ? undefined : { scale: 0.97 }}
                  transition={SPRING.pop}
                  className="spatial-focus relative flex min-h-11 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-1.5 transition-colors"
                  style={
                    active
                      ? {
                          background: "var(--grad-brand)",
                          color: "#FFFFFF",
                          boxShadow: "0 8px 20px -8px rgba(14, 165, 233, 0.55)",
                        }
                      : {
                          backgroundColor: "var(--surface-inset-bg)",
                          color: "var(--text-secondary)",
                        }
                  }
                >
                  <Icon size={14} strokeWidth={2.2} aria-hidden="true" />
                  <span className="font-mono text-[11px] font-bold">
                    {preset.label}
                  </span>
                </motion.button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Big Tactile Steppers for Waiting Patients & Est. Wait Time */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section
          aria-labelledby="stepper-waiting-heading"
          className="glass-1 flex flex-col gap-5 rounded-[22px] p-4 sm:p-6"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span
                className="grid h-10 w-10 shrink-0 place-items-center rounded-xl"
                style={{
                  backgroundColor: "var(--cat-rest-bg)",
                  color: "var(--cat-rest-text)",
                }}
                aria-hidden="true"
              >
                <Users size={19} strokeWidth={2.1} />
              </span>
              <div>
                <h2
                  id="stepper-waiting-heading"
                  className="text-[15px] font-bold tracking-[-0.01em]"
                  style={{ color: "var(--text-primary)" }}
                >
                  Waiting Patients
                </h2>
                <p
                  className="text-xs"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Current reception lobby count
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                updateLiveQueue({ waitingPatients: 0, estWaitMinutes: 0 })
              }
              className="spatial-focus inline-flex min-h-11 cursor-pointer items-center rounded-full px-3.5 text-xs font-semibold transition-colors hover:bg-[var(--surface-hover)]"
              style={{
                backgroundColor: "var(--surface-inset-bg)",
                color: "var(--text-secondary)",
              }}
            >
              Clear Queue
            </button>
          </div>

          <div
            className="flex items-center justify-between gap-3 rounded-[20px] p-3"
            style={{
              backgroundColor: "var(--surface-inset-bg)",
              boxShadow: "var(--surface-inset-shadow)",
            }}
          >
            <motion.button
              type="button"
              aria-label="Decrease waiting patients"
              disabled={liveQueue.waitingPatients <= 0}
              onClick={() =>
                updateLiveQueue({
                  waitingPatients: liveQueue.waitingPatients - 1,
                  estWaitMinutes: Math.max(0, liveQueue.estWaitMinutes - 5),
                })
              }
              whileTap={reduced ? undefined : { scale: 0.92 }}
              transition={SPRING.pop}
              className={stepBtnClass}
              style={{
                backgroundColor: "var(--glass-2-bg)",
                borderTop: "1px solid var(--glass-2-spec)",
                color: "var(--text-primary)",
                boxShadow: "var(--glass-2-shadow)",
              }}
            >
              <Minus size={24} strokeWidth={2.4} aria-hidden="true" />
            </motion.button>

            <div className="relative flex h-16 flex-1 items-center justify-center overflow-hidden">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={liveQueue.waitingPatients}
                  initial={reduced ? false : { y: 20, opacity: 0, scale: 0.88 }}
                  animate={{ y: 0, opacity: 1, scale: 1 }}
                  exit={reduced ? undefined : { y: -20, opacity: 0, scale: 0.88 }}
                  transition={reduced ? INSTANT : SPRING.soft}
                  className="font-mono text-[42px] font-bold leading-none tabular-nums sm:text-[48px]"
                  style={{ color: isLight ? "#047857" : "#34D399" }}
                >
                  {liveQueue.waitingPatients}
                </motion.span>
              </AnimatePresence>
            </div>

            <motion.button
              type="button"
              aria-label="Increase waiting patients"
              disabled={liveQueue.waitingPatients >= 99}
              onClick={() =>
                updateLiveQueue({
                  waitingPatients: liveQueue.waitingPatients + 1,
                  estWaitMinutes: Math.min(240, liveQueue.estWaitMinutes + 5),
                })
              }
              whileTap={reduced ? undefined : { scale: 0.92 }}
              transition={SPRING.pop}
              className={stepBtnClass}
              style={{
                background: "var(--grad-emerald)",
                color: "#FFFFFF",
                boxShadow: "0 10px 24px -8px rgba(16, 185, 129, 0.55)",
              }}
            >
              <Plus size={24} strokeWidth={2.4} aria-hidden="true" />
            </motion.button>
          </div>
        </section>

        <section
          aria-labelledby="stepper-wait-heading"
          className="glass-1 flex flex-col gap-5 rounded-[22px] p-4 sm:p-6"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span
                className="grid h-10 w-10 shrink-0 place-items-center rounded-xl"
                style={{
                  backgroundColor: "var(--cat-diag-bg)",
                  color: "var(--cat-diag-text)",
                }}
                aria-hidden="true"
              >
                <Clock size={19} strokeWidth={2.1} />
              </span>
              <div>
                <h2
                  id="stepper-wait-heading"
                  className="text-[15px] font-bold tracking-[-0.01em]"
                  style={{ color: "var(--text-primary)" }}
                >
                  Est. Wait Time
                </h2>
                <p
                  className="text-xs"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Adjusted in 5-minute increments
                </p>
              </div>
            </div>
            <span
              className="rounded-full px-3 py-1 font-mono text-[11px] font-bold tabular-nums"
              style={{
                backgroundColor: "var(--cat-diag-bg)",
                color: "var(--cat-diag-text)",
              }}
            >
              mins
            </span>
          </div>

          <div
            className="flex items-center justify-between gap-3 rounded-[20px] p-3"
            style={{
              backgroundColor: "var(--surface-inset-bg)",
              boxShadow: "var(--surface-inset-shadow)",
            }}
          >
            <motion.button
              type="button"
              aria-label="Decrease estimated wait time by 5 minutes"
              disabled={liveQueue.estWaitMinutes <= 0}
              onClick={() =>
                updateLiveQueue({
                  estWaitMinutes: Math.max(0, liveQueue.estWaitMinutes - 5),
                })
              }
              whileTap={reduced ? undefined : { scale: 0.92 }}
              transition={SPRING.pop}
              className={stepBtnClass}
              style={{
                backgroundColor: "var(--glass-2-bg)",
                borderTop: "1px solid var(--glass-2-spec)",
                color: "var(--text-primary)",
                boxShadow: "var(--glass-2-shadow)",
              }}
            >
              <Minus size={24} strokeWidth={2.4} aria-hidden="true" />
            </motion.button>

            <div className="relative flex h-16 flex-1 items-center justify-center overflow-hidden">
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.span
                  key={liveQueue.estWaitMinutes}
                  initial={reduced ? false : { y: 20, opacity: 0, scale: 0.88 }}
                  animate={{ y: 0, opacity: 1, scale: 1 }}
                  exit={reduced ? undefined : { y: -20, opacity: 0, scale: 0.88 }}
                  transition={reduced ? INSTANT : SPRING.soft}
                  className="font-mono text-[42px] font-bold leading-none tabular-nums sm:text-[48px]"
                  style={{ color: "var(--accent-primary)" }}
                >
                  {liveQueue.estWaitMinutes}
                </motion.span>
              </AnimatePresence>
            </div>

            <motion.button
              type="button"
              aria-label="Increase estimated wait time by 5 minutes"
              disabled={liveQueue.estWaitMinutes >= 240}
              onClick={() =>
                updateLiveQueue({
                  estWaitMinutes: Math.min(240, liveQueue.estWaitMinutes + 5),
                })
              }
              whileTap={reduced ? undefined : { scale: 0.92 }}
              transition={SPRING.pop}
              className={stepBtnClass}
              style={{
                background: "var(--grad-brand)",
                color: "#FFFFFF",
                boxShadow: "0 10px 24px -8px rgba(14, 165, 233, 0.55)",
              }}
            >
              <Plus size={24} strokeWidth={2.4} aria-hidden="true" />
            </motion.button>
          </div>

          <div className="flex flex-wrap gap-2">
            {WAIT_PRESETS.map((minutes) => {
              const isActive = liveQueue.estWaitMinutes === minutes;
              return (
                <button
                  key={minutes}
                  type="button"
                  onClick={() => updateLiveQueue({ estWaitMinutes: minutes })}
                  className="spatial-focus inline-flex min-h-11 flex-1 cursor-pointer items-center justify-center rounded-xl px-2 font-mono text-xs font-bold tabular-nums transition-colors"
                  style={
                    isActive
                      ? {
                          background: "var(--grad-brand)",
                          color: "#FFFFFF",
                        }
                      : {
                          backgroundColor: "var(--surface-inset-bg)",
                          color: "var(--text-secondary)",
                        }
                  }
                >
                  {minutes}m
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Queue Status Selector & Optional Notice Banner */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <section
          aria-labelledby="status-selector-heading"
          className="glass-1 flex flex-col gap-3.5 rounded-[22px] p-4 sm:p-6 lg:col-span-7"
        >
          <h2
            id="status-selector-heading"
            className="text-[15px] font-bold tracking-[-0.01em]"
            style={{ color: "var(--text-primary)" }}
          >
            Clinic Live Status
          </h2>

          <div
            role="radiogroup"
            aria-label="Set live clinic queue status"
            className="flex flex-wrap gap-2"
          >
            {QUEUE_STATUS_PRESETS.map((preset) => {
              const active = liveQueue.statusLabel === preset;
              const tone = getQueueTone(preset);
              const activeBg =
                tone === "closed"
                  ? "linear-gradient(135deg, #F43F5E 0%, #E11D48 100%)"
                  : tone === "busy"
                    ? "linear-gradient(135deg, #F59E0B 0%, #D97706 100%)"
                    : "var(--grad-emerald)";

              return (
                <motion.button
                  key={preset}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => updateLiveQueue({ statusLabel: preset })}
                  whileTap={reduced ? undefined : { scale: 0.97 }}
                  transition={SPRING.pop}
                  className="spatial-focus inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-all sm:text-[13px]"
                  style={
                    active
                      ? {
                          background: activeBg,
                          color: "#FFFFFF",
                          boxShadow: "0 8px 20px -8px rgba(15, 23, 42, 0.35)",
                        }
                      : {
                          backgroundColor: "var(--surface-inset-bg)",
                          color: "var(--text-secondary)",
                        }
                  }
                >
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{
                      backgroundColor: active
                        ? "#FFFFFF"
                        : tone === "closed"
                          ? "#F43F5E"
                          : tone === "busy"
                            ? "#F59E0B"
                            : "#10B981",
                    }}
                    aria-hidden="true"
                  />
                  <span>{preset}</span>
                </motion.button>
              );
            })}
          </div>
        </section>

        <section
          aria-labelledby="quick-notice-heading"
          className="glass-1 flex flex-col gap-3 rounded-[22px] p-4 sm:p-6 lg:col-span-5"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Megaphone
                size={16}
                strokeWidth={2.1}
                style={{ color: "var(--accent-primary)" }}
                aria-hidden="true"
              />
              <h2
                id="quick-notice-heading"
                className="text-[15px] font-bold tracking-[-0.01em]"
                style={{ color: "var(--text-primary)" }}
              >
                Quick Notice Banner
              </h2>
            </div>
            {profile.noticeBanner.trim() ? (
              <button
                type="button"
                onClick={() => updateProfile({ noticeBanner: "" })}
                className="spatial-focus min-h-11 cursor-pointer rounded-full px-3 text-xs font-semibold hover:bg-[var(--surface-hover)]"
                style={{ color: "var(--text-secondary)" }}
              >
                Clear
              </button>
            ) : null}
          </div>

          <input
            type="text"
            maxLength={STORE_LIMITS.noticeBanner}
            value={profile.noticeBanner}
            onChange={(event) =>
              updateProfile({ noticeBanner: event.target.value })
            }
            placeholder="Optional banner shown below the header on /"
            aria-label="Optional notice banner text"
            className="spatial-focus min-h-11 w-full rounded-[14px] px-3.5 text-sm placeholder:opacity-55"
            style={{
              backgroundColor: "var(--surface-inset-bg)",
              borderTop: "1px solid var(--glass-1-spec)",
              boxShadow: "var(--surface-inset-shadow)",
              color: "var(--text-primary)",
            }}
          />
          <p className="text-xs" style={{ color: "var(--text-tertiary)" }}>
            Example: &quot;Evening OPD opens 5:30 PM today — emergency calls
            answered immediately.&quot;
          </p>
        </section>
      </div>

      {/* Recent Appointments Snapshot */}
      <section className="glass-1 flex flex-col gap-3 rounded-[22px] p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2
            className="text-[15px] font-bold tracking-[-0.01em]"
            style={{ color: "var(--text-primary)" }}
          >
            Recent Queue Activity
          </h2>
          <button
            type="button"
            onClick={onOpenAppointments}
            className="spatial-focus inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-xs font-bold transition-colors hover:bg-[var(--surface-hover)]"
            style={{
              backgroundColor: "var(--cat-diag-bg)",
              color: "var(--cat-diag-text)",
            }}
          >
            <span>Manage All</span>
            <ArrowRight size={14} strokeWidth={2.2} aria-hidden="true" />
          </button>
        </div>

        {recentAppointments.length === 0 ? (
          <p
            className="rounded-2xl py-6 text-center text-sm"
            style={{
              backgroundColor: "var(--surface-inset-bg)",
              color: "var(--text-secondary)",
            }}
          >
            No appointments queued yet. Bookings from #book appear here live.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {recentAppointments.map((apt) => (
              <div
                key={apt.id}
                className="flex min-w-0 items-center justify-between gap-3 rounded-2xl px-3.5 py-3"
                style={{ backgroundColor: "var(--surface-inset-bg)" }}
              >
                <div className="min-w-0">
                  <p
                    className="truncate text-sm font-semibold"
                    style={{ color: "var(--text-primary)" }}
                  >
                    {apt.patientName}
                  </p>
                  <p
                    className="truncate text-xs"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    {apt.treatment} &bull; {apt.slotLabel}
                  </p>
                </div>
                <span
                  className="shrink-0 rounded-full px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.06em]"
                  style={{
                    backgroundColor:
                      apt.status === "Confirmed" || apt.status === "Completed"
                        ? "var(--cat-rest-bg)"
                        : apt.status === "Cancelled"
                          ? "rgba(244, 63, 94, 0.14)"
                          : "rgba(245, 158, 11, 0.16)",
                    color:
                      apt.status === "Confirmed" || apt.status === "Completed"
                        ? isLight
                          ? "#047857"
                          : "#6EE7B7"
                        : apt.status === "Cancelled"
                          ? isLight
                            ? "#E11D48"
                            : "#FB7185"
                          : isLight
                            ? "#B45309"
                            : "#FBBF24",
                  }}
                >
                  {apt.status}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
