"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import { useState } from "react";
import Link from "next/link";
import { useClinicStore } from "@/components/ClinicStoreProvider";
import { useTheme } from "@/components/ThemeProvider";
import { AdminQrStandeeCard } from "@/components/admin/AdminQrStandeeCard";
import {
  SLOT_AVAILABILITY_OPTIONS,
  STORE_LIMITS,
  type SlotAvailability,
} from "@/lib/clinicStore";
import { EASE, INSTANT, SPRING } from "@/lib/motion";
import { type RateCardPriceMode } from "@/lib/rates";

const PERIODS = ["Morning", "Evening"] as const;

/** One-tap OPD time fields shown in the Auto OPD Schedule section. */
const TIME_INPUTS: readonly {
  field:
    | "morningStart"
    | "morningEnd"
    | "eveningStart"
    | "eveningEnd";
  label: string;
}[] = [
  { field: "morningStart", label: "Morning Start" },
  { field: "morningEnd", label: "Morning End" },
  { field: "eveningStart", label: "Evening Start" },
  { field: "eveningEnd", label: "Evening End" },
];

/** Sunday-through-Saturday closed-day pills (0 = Sunday … 6 = Saturday). */
const CLOSED_DAY_PILLS: readonly { day: number; label: string }[] = [
  { day: 0, label: "Sun" },
  { day: 1, label: "Mon" },
  { day: 2, label: "Tue" },
  { day: 3, label: "Wed" },
  { day: 4, label: "Thu" },
  { day: 5, label: "Fri" },
  { day: 6, label: "Sat" },
];

/** Segmented options for the rate card price display mode control. */
const PRICE_MODE_OPTIONS: readonly {
  value: RateCardPriceMode;
  label: string;
  hint: string;
}[] = [
  { value: "exact", label: "Exact", hint: "₹4,500" },
  { value: "range", label: "Range", hint: "₹4,000 – ₹5,000" },
  { value: "consultation", label: "On Consultation", hint: "No fee shown" },
];

/** Reused strict HH:MM pattern so cleared time inputs never patch the store. */
const OPD_TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Props for the reusable admin toggle switch. */
interface AdminToggleProps {
  /** Accessible element id, paired with the visible `htmlFor` label. */
  id: string;
  /** Whether the control is currently on. */
  checked: boolean;
  /** Toggles the control state. */
  onToggle: () => void;
}

/** Compact accessible switch with a spring-animated knob. */
function AdminToggle({ id, checked, onToggle }: AdminToggleProps) {
  const reduced = useReducedMotion() === true;
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onToggle}
      className="spatial-focus relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors"
      style={{
        background: checked ? "var(--grad-emerald)" : "var(--pill-track-bg)",
      }}
    >
      <motion.span
        aria-hidden="true"
        className="absolute h-5 w-5 rounded-full bg-white shadow-md"
        animate={{ x: checked ? 22 : 2 }}
        transition={reduced ? INSTANT : SPRING.entrance}
      />
    </button>
  );
}

function getSlotStatusMeta(availability: SlotAvailability, isLight: boolean) {
  if (availability === "Full") {
    return {
      groupLabel: "Full",
      solid: "linear-gradient(135deg, #F43F5E 0%, #E11D48 100%)",
      tint: "rgba(244, 63, 94, 0.14)",
      text: isLight ? "#E11D48" : "#FB7185",
    };
  }
  if (availability === "1 left" || availability === "2 left") {
    return {
      groupLabel: "Limited",
      solid: "linear-gradient(135deg, #F59E0B 0%, #D97706 100%)",
      tint: isLight ? "rgba(245, 158, 11, 0.15)" : "rgba(245, 158, 11, 0.18)",
      text: isLight ? "#B45309" : "#FBBF24",
    };
  }
  return {
    groupLabel: "Available",
    solid: "var(--grad-emerald)",
    tint: "var(--cat-rest-bg)",
    text: isLight ? "#047857" : "#6EE7B7",
  };
}

/**
 * Admin Slots & Clinic Settings tab: Morning/Evening slot availability
 * toggles (`Available` / `2 left` / `1 left` / `Full`), editable clinic profile
 * and regulatory details, optional notice banner, and Reset Demo Data action.
 */
export function AdminSettingsTab() {
  const { isLight } = useTheme();
  const {
    slots,
    profile,
    compliance,
    queueSchedule,
    updateSlotAvailability,
    updateProfile,
    updateCompliance,
    updateQueueSchedule,
    resetDemoData,
  } = useClinicStore();
  const reduced = useReducedMotion() === true;

  const [confirmReset, setConfirmReset] = useState<boolean>(false);
  const [resetSuccess, setResetSuccess] = useState<boolean>(false);

  const inputStyle = {
    backgroundColor: "var(--surface-inset-bg)",
    borderTop: "1px solid var(--glass-1-spec)",
    boxShadow: "var(--surface-inset-shadow)",
    color: "var(--text-primary)",
  };

  const handleConfirmReset = () => {
    resetDemoData();
    setConfirmReset(false);
    setResetSuccess(true);
    window.setTimeout(() => setResetSuccess(false), 3200);
  };

  const handleTimeChange = (
    field: "morningStart" | "morningEnd" | "eveningStart" | "eveningEnd",
    rawValue: string,
  ) => {
    if (OPD_TIME_PATTERN.test(rawValue)) {
      updateQueueSchedule({ [field]: rawValue });
    }
  };

  const toggleClosedDay = (day: number) => {
    const closedDays = queueSchedule.closedDays.includes(day)
      ? queueSchedule.closedDays.filter((entry) => entry !== day)
      : [...queueSchedule.closedDays, day].sort(
          (a, b) => a - b,
        );
    updateQueueSchedule({ closedDays });
  };

  const togglePriceMode = (value: RateCardPriceMode) => {
    updateCompliance({ rateCardPriceMode: value });
  };

  const toggleTrustMetrics = () => {
    updateCompliance({
      showTrustMetrics: !compliance.showTrustMetrics,
    });
  };

  const toggleBundleBadge = () => {
    updateCompliance({
      showBundleSavingsBadge: !compliance.showBundleSavingsBadge,
    });
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Slot Availability Controls */}
      <section
        aria-labelledby="admin-slots-heading"
        className="glass-1 flex flex-col gap-4 rounded-[22px] p-4 sm:p-6"
      >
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
              id="admin-slots-heading"
              className="text-[16px] font-bold tracking-[-0.01em]"
              style={{ color: "var(--text-primary)" }}
            >
              Morning &amp; Evening Slot Availability
            </h2>
            <p
              className="text-xs"
              style={{ color: "var(--text-secondary)" }}
            >
              Marking a slot Full immediately blocks booking on #book and dims
              it on the hero schedule.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {PERIODS.map((period) => {
            const periodSlots = slots.filter((slot) => slot.period === period);
            return (
              <div
                key={period}
                className="flex flex-col gap-3 rounded-[18px] p-3.5 sm:p-4"
                style={{ backgroundColor: "var(--surface-inset-bg)" }}
              >
                <span
                  className="font-mono text-[11px] font-bold uppercase tracking-[0.12em]"
                  style={{ color: "var(--text-tertiary)" }}
                >
                  {period} OPD Windows
                </span>

                {periodSlots.map((slot) => {
                  const meta = getSlotStatusMeta(slot.availability, isLight);
                  return (
                    <div
                      key={slot.id}
                      className="flex flex-col gap-2.5 rounded-2xl p-3"
                      style={{
                        backgroundColor: "var(--glass-1-bg)",
                        borderTop: "1px solid var(--surface-hairline)",
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="font-mono text-sm font-bold tabular-nums"
                          style={{ color: "var(--text-primary)" }}
                        >
                          {slot.label}
                        </span>
                        <span
                          className="rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.06em]"
                          style={{
                            backgroundColor: meta.tint,
                            color: meta.text,
                          }}
                        >
                          {meta.groupLabel} &bull; {slot.availability}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                        {SLOT_AVAILABILITY_OPTIONS.map((option) => {
                          const active = slot.availability === option;
                          const optionMeta = getSlotStatusMeta(option, isLight);
                          return (
                            <motion.button
                              key={option}
                              type="button"
                              aria-pressed={active}
                              onClick={() =>
                                updateSlotAvailability(slot.id, option)
                              }
                              whileTap={reduced ? undefined : { scale: 0.96 }}
                              transition={SPRING.pop}
                              className="spatial-focus inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl px-2 text-xs font-semibold transition-all"
                              style={
                                active
                                  ? {
                                      background: optionMeta.solid,
                                      color: "#FFFFFF",
                                    }
                                  : {
                                      backgroundColor: "var(--surface-inset-bg)",
                                      color: "var(--text-secondary)",
                                    }
                              }
                            >
                              {option}
                            </motion.button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      </section>

      {/* Auto OPD Schedule: Hours & Closed Days */}
      <section
        aria-labelledby="admin-opd-heading"
        className="glass-1 flex flex-col gap-4 rounded-[22px] p-4 sm:p-6"
      >
        <div className="flex items-center gap-2.5">
          <span
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl"
            style={{
              backgroundColor: "var(--cat-rest-bg)",
              color: isLight ? "#047857" : "#6EE7B7",
            }}
            aria-hidden="true"
          >
            <CalendarDays size={19} strokeWidth={2.1} />
          </span>
          <div>
            <h2
              id="admin-opd-heading"
              className="text-[16px] font-bold tracking-[-0.01em]"
              style={{ color: "var(--text-primary)" }}
            >
              Auto OPD Schedule (IST)
            </h2>
            <p
              className="text-xs"
              style={{ color: "var(--text-secondary)" }}
            >
              In Auto (IST Schedule) mode, the main site automatically shows
              pre-open, midday break, after-hours, and weekly-off banners.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div
            className="flex flex-col gap-3 rounded-[18px] p-3.5 sm:p-4"
            style={{ backgroundColor: "var(--surface-inset-bg)" }}
          >
            <span
              className="font-mono text-[11px] font-bold uppercase tracking-[0.12em]"
              style={{ color: "var(--text-tertiary)" }}
            >
              OPD Hours
            </span>
            <div className="grid grid-cols-2 gap-2.5">
              {TIME_INPUTS.map((entry) => (
                <div key={entry.field} className="flex flex-col gap-1.5">
                  <label
                    htmlFor={`opd-time-${entry.field}`}
                    className="text-xs font-semibold"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    {entry.label}
                  </label>
                  <input
                    id={`opd-time-${entry.field}`}
                    type="time"
                    value={queueSchedule[entry.field]}
                    onChange={(event) =>
                      handleTimeChange(entry.field, event.target.value)
                    }
                    className="spatial-focus min-h-11 rounded-[14px] px-3.5 font-mono text-sm tabular-nums"
                    style={inputStyle}
                  />
                </div>
              ))}
            </div>
          </div>

          <div
            className="flex flex-col gap-3 rounded-[18px] p-3.5 sm:p-4"
            style={{ backgroundColor: "var(--surface-inset-bg)" }}
          >
            <span
              className="font-mono text-[11px] font-bold uppercase tracking-[0.12em]"
              style={{ color: "var(--text-tertiary)" }}
            >
              Closed Days (Select None = Open Every Day)
            </span>
            <div
              role="group"
              aria-label="Toggle clinic closed days"
              className="grid grid-cols-4 gap-1.5 sm:grid-cols-7"
            >
              {CLOSED_DAY_PILLS.map((pill) => {
                const active = queueSchedule.closedDays.includes(pill.day);
                return (
                  <motion.button
                    key={pill.day}
                    type="button"
                    aria-pressed={active}
                    onClick={() => toggleClosedDay(pill.day)}
                    whileTap={reduced ? undefined : { scale: 0.96 }}
                    transition={SPRING.pop}
                    className="spatial-focus inline-flex min-h-11 cursor-pointer items-center justify-center rounded-xl text-xs font-bold transition-all"
                    style={
                      active
                        ? {
                            background:
                              "linear-gradient(135deg, #F43F5E 0%, #E11D48 100%)",
                            color: "#FFFFFF",
                            boxShadow:
                              "0 6px 16px -8px rgba(244, 63, 94, 0.6)",
                          }
                        : {
                            backgroundColor: "var(--glass-1-bg)",
                            color: "var(--text-secondary)",
                            border: "1px solid var(--surface-hairline)",
                          }
                    }
                  >
                    {pill.label}
                  </motion.button>
                );
              })}
            </div>
            <p className="text-[11px]" style={{ color: "var(--text-tertiary)" }}>
              Closed days feed the next-open-date auto-set in the booking date
              picker.
            </p>
          </div>
        </div>
      </section>

      {/* DCI Compliance & Visibility Controls */}
      <section
        aria-labelledby="admin-dci-heading"
        className="glass-1 flex flex-col gap-4 rounded-[22px] p-4 sm:p-6"
      >
        <div className="flex items-center gap-2.5">
          <span
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl"
            style={{
              backgroundColor: "var(--cat-imp-bg)",
              color: "var(--cat-imp-text)",
            }}
            aria-hidden="true"
          >
            <ShieldCheck size={19} strokeWidth={2.1} />
          </span>
          <div>
            <h2
              id="admin-dci-heading"
              className="text-[16px] font-bold tracking-[-0.01em]"
              style={{ color: "var(--text-primary)" }}
            >
              DCI Compliance &amp; Visibility
            </h2>
            <p
              className="text-xs"
              style={{ color: "var(--text-secondary)" }}
            >
              Control trust-metric visibility, bundle savings badges, and the
              rate card price display mode across the main site.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div
            className="flex min-h-16 items-center justify-between gap-3 rounded-2xl p-3.5"
            style={{
              backgroundColor: "var(--glass-1-bg)",
              borderTop: "1px solid var(--surface-hairline)",
            }}
          >
            <div className="flex flex-col gap-1">
              <label
                htmlFor="dci-trust-metrics"
                className="text-sm font-semibold"
                style={{ color: "var(--text-primary)" }}
              >
                Show Trust Metrics
              </label>
              <p className="text-[11px]" style={{ color: "var(--text-tertiary)" }}>
                Treated smiles, pain-free gauge, and satisfaction bento grid.
              </p>
            </div>
            <AdminToggle
              id="dci-trust-metrics"
              checked={compliance.showTrustMetrics}
              onToggle={toggleTrustMetrics}
            />
          </div>

          <div
            className="flex min-h-16 items-center justify-between gap-3 rounded-2xl p-3.5"
            style={{
              backgroundColor: "var(--glass-1-bg)",
              borderTop: "1px solid var(--surface-hairline)",
            }}
          >
            <div className="flex flex-col gap-1">
              <label
                htmlFor="dci-bundle-badge"
                className="text-sm font-semibold"
                style={{ color: "var(--text-primary)" }}
              >
                Show Bundle Savings Badge
              </label>
              <p className="text-[11px]" style={{ color: "var(--text-tertiary)" }}>
                The &ldquo;-NN%&rdquo; spring badge on the EMI Simulator bundle.
              </p>
            </div>
            <AdminToggle
              id="dci-bundle-badge"
              checked={compliance.showBundleSavingsBadge}
              onToggle={toggleBundleBadge}
            />
          </div>

          <div
            className="flex flex-col gap-2.5 rounded-2xl p-3.5 sm:col-span-2"
            style={{
              backgroundColor: "var(--glass-1-bg)",
              borderTop: "1px solid var(--surface-hairline)",
            }}
          >
            <label
              className="text-sm font-semibold"
              style={{ color: "var(--text-primary)" }}
            >
              Rate Card Price Display Mode
            </label>
            <div
              role="radiogroup"
              aria-label="Rate card price display mode"
              className="grid grid-cols-3 gap-1.5"
            >
              {PRICE_MODE_OPTIONS.map((option) => {
                const active = compliance.rateCardPriceMode === option.value;
                return (
                  <motion.button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => togglePriceMode(option.value)}
                    whileTap={reduced ? undefined : { scale: 0.97 }}
                    transition={SPRING.pop}
                    className="spatial-focus flex min-h-11 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl px-2 py-1.5 transition-colors"
                    style={
                      active
                        ? {
                            background: "var(--grad-brand)",
                            color: "#FFFFFF",
                            boxShadow:
                              "0 8px 20px -8px rgba(14, 165, 233, 0.55)",
                          }
                        : {
                            backgroundColor: "var(--surface-inset-bg)",
                            color: "var(--text-secondary)",
                          }
                    }
                  >
                    <span className="text-[12px] font-bold">
                      {option.label}
                    </span>
                    <span className="font-mono text-[10px] opacity-75">
                      {option.hint}
                    </span>
                  </motion.button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Clinic Profile & Regulatory Credentials */}
      <section
        aria-labelledby="admin-profile-heading"
        className="glass-1 flex flex-col gap-4 rounded-[22px] p-4 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span
              className="grid h-10 w-10 shrink-0 place-items-center rounded-xl"
              style={{
                backgroundColor: "var(--cat-imp-bg)",
                color: "var(--cat-imp-text)",
              }}
              aria-hidden="true"
            >
              <Building2 size={19} strokeWidth={2.1} />
            </span>
            <div>
              <h2
                id="admin-profile-heading"
                className="text-[16px] font-bold tracking-[-0.01em]"
                style={{ color: "var(--text-primary)" }}
              >
                Clinic Profile &amp; Contact Settings
              </h2>
              <p
                className="text-xs"
                style={{ color: "var(--text-secondary)" }}
              >
                Edits sync live to the header, doctor card, footer, WhatsApp
                CTAs, and Reception QR Standee.
              </p>
            </div>
          </div>

          <span
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.06em]"
            style={{
              backgroundColor: "var(--cat-rest-bg)",
              color: isLight ? "#047857" : "#6EE7B7",
            }}
          >
            <ShieldCheck size={13} strokeWidth={2.2} aria-hidden="true" />
            Auto-Synced
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="clinic-short-name"
              className="text-xs font-semibold"
              style={{ color: "var(--text-secondary)" }}
            >
              Short Clinic Name (Top Bar)
            </label>
            <input
              id="clinic-short-name"
              type="text"
              maxLength={STORE_LIMITS.clinicName}
              value={profile.clinicName}
              onChange={(event) =>
                updateProfile({ clinicName: event.target.value })
              }
              className="spatial-focus min-h-11 rounded-[14px] px-3.5 text-sm"
              style={inputStyle}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="clinic-full-name"
              className="text-xs font-semibold"
              style={{ color: "var(--text-secondary)" }}
            >
              Full Clinic Name (Footer &amp; Standee)
            </label>
            <input
              id="clinic-full-name"
              type="text"
              maxLength={STORE_LIMITS.clinicFullName}
              value={profile.clinicFullName}
              onChange={(event) =>
                updateProfile({ clinicFullName: event.target.value })
              }
              className="spatial-focus min-h-11 rounded-[14px] px-3.5 text-sm"
              style={inputStyle}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="clinic-doctor-name"
              className="text-xs font-semibold"
              style={{ color: "var(--text-secondary)" }}
            >
              Lead Doctor Name
            </label>
            <input
              id="clinic-doctor-name"
              type="text"
              maxLength={STORE_LIMITS.doctorName}
              value={profile.doctorName}
              onChange={(event) =>
                updateProfile({ doctorName: event.target.value })
              }
              className="spatial-focus min-h-11 rounded-[14px] px-3.5 text-sm"
              style={inputStyle}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="clinic-reg-no"
              className="text-xs font-semibold"
              style={{ color: "var(--text-secondary)" }}
            >
              Registration Number (MSDC)
            </label>
            <input
              id="clinic-reg-no"
              type="text"
              maxLength={STORE_LIMITS.registrationNumber}
              value={profile.registrationNumber}
              onChange={(event) =>
                updateProfile({ registrationNumber: event.target.value })
              }
              className="spatial-focus min-h-11 rounded-[14px] px-3.5 font-mono text-sm tabular-nums"
              style={inputStyle}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="clinic-qualification"
              className="text-xs font-semibold"
              style={{ color: "var(--text-secondary)" }}
            >
              Doctor Qualification
            </label>
            <input
              id="clinic-qualification"
              type="text"
              maxLength={STORE_LIMITS.doctorQualification}
              value={profile.doctorQualification}
              onChange={(event) =>
                updateProfile({ doctorQualification: event.target.value })
              }
              className="spatial-focus min-h-11 rounded-[14px] px-3.5 text-sm"
              style={inputStyle}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="clinic-experience"
              className="text-xs font-semibold"
              style={{ color: "var(--text-secondary)" }}
            >
              Experience Summary
            </label>
            <input
              id="clinic-experience"
              type="text"
              maxLength={STORE_LIMITS.doctorExperience}
              value={profile.doctorExperience}
              onChange={(event) =>
                updateProfile({ doctorExperience: event.target.value })
              }
              className="spatial-focus min-h-11 rounded-[14px] px-3.5 text-sm"
              style={inputStyle}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="clinic-phone"
              className="text-xs font-semibold"
              style={{ color: "var(--text-secondary)" }}
            >
              Phone Number (Display)
            </label>
            <input
              id="clinic-phone"
              type="tel"
              maxLength={STORE_LIMITS.phoneDisplay}
              value={profile.phoneDisplay}
              onChange={(event) =>
                updateProfile({ phoneDisplay: event.target.value })
              }
              className="spatial-focus min-h-11 rounded-[14px] px-3.5 font-mono text-sm tabular-nums"
              style={inputStyle}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="clinic-whatsapp"
              className="text-xs font-semibold"
              style={{ color: "var(--text-secondary)" }}
            >
              WhatsApp Number (Country code + digits)
            </label>
            <input
              id="clinic-whatsapp"
              type="tel"
              inputMode="numeric"
              maxLength={STORE_LIMITS.whatsappNumber}
              value={profile.whatsappNumber}
              onChange={(event) =>
                updateProfile({ whatsappNumber: event.target.value })
              }
              className="spatial-focus min-h-11 rounded-[14px] px-3.5 font-mono text-sm tabular-nums"
              style={inputStyle}
            />
          </div>

          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <label
              htmlFor="clinic-timings"
              className="text-xs font-semibold"
              style={{ color: "var(--text-secondary)" }}
            >
              Clinic Timings
            </label>
            <input
              id="clinic-timings"
              type="text"
              maxLength={STORE_LIMITS.timings}
              value={profile.timings}
              onChange={(event) =>
                updateProfile({ timings: event.target.value })
              }
              className="spatial-focus min-h-11 rounded-[14px] px-3.5 text-sm"
              style={inputStyle}
            />
          </div>

          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <label
              htmlFor="clinic-sunday-note"
              className="text-xs font-semibold"
              style={{ color: "var(--text-secondary)" }}
            >
              Sunday / Emergency Schedule Note
            </label>
            <input
              id="clinic-sunday-note"
              type="text"
              maxLength={STORE_LIMITS.sundayNote}
              value={profile.sundayNote}
              onChange={(event) =>
                updateProfile({ sundayNote: event.target.value })
              }
              className="spatial-focus min-h-11 rounded-[14px] px-3.5 text-sm"
              style={inputStyle}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="clinic-location-short"
              className="text-xs font-semibold"
              style={{ color: "var(--text-secondary)" }}
            >
              Location Subtitle
            </label>
            <input
              id="clinic-location-short"
              type="text"
              maxLength={STORE_LIMITS.locationShort}
              value={profile.locationShort}
              onChange={(event) =>
                updateProfile({ locationShort: event.target.value })
              }
              className="spatial-focus min-h-11 rounded-[14px] px-3.5 text-sm"
              style={inputStyle}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="clinic-address"
              className="text-xs font-semibold"
              style={{ color: "var(--text-secondary)" }}
            >
              Full Street Address
            </label>
            <input
              id="clinic-address"
              type="text"
              maxLength={STORE_LIMITS.address}
              value={profile.address}
              onChange={(event) =>
                updateProfile({ address: event.target.value })
              }
              className="spatial-focus min-h-11 rounded-[14px] px-3.5 text-sm"
              style={inputStyle}
            />
          </div>

          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <label
              htmlFor="clinic-notice"
              className="text-xs font-semibold"
              style={{ color: "var(--text-secondary)" }}
            >
              Optional Site Notice Banner
            </label>
            <input
              id="clinic-notice"
              type="text"
              maxLength={STORE_LIMITS.noticeBanner}
              value={profile.noticeBanner}
              onChange={(event) =>
                updateProfile({ noticeBanner: event.target.value })
              }
              placeholder="Leave empty to hide the announcement banner on /"
              className="spatial-focus min-h-11 rounded-[14px] px-3.5 text-sm placeholder:opacity-55"
              style={inputStyle}
            />
          </div>

          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="clinic-maps-url"
                className="text-xs font-semibold"
                style={{ color: "var(--text-secondary)" }}
              >
                Google Maps URL
              </label>
              <p
                className="text-[11px] leading-relaxed"
                style={{ color: "var(--text-tertiary)" }}
              >
                Synced to the Map link on /, the .vcf download, and the QR standee.
              </p>
            </div>
            <input
              id="clinic-maps-url"
              type="url"
              inputMode="url"
              maxLength={STORE_LIMITS.mapsUrl}
              value={profile.googleMapsUrl}
              onChange={(event) =>
                updateProfile({ googleMapsUrl: event.target.value })
              }
              placeholder="https://maps.google.com/?q=…"
              className="spatial-focus min-h-11 rounded-[14px] px-3.5 font-mono text-[13px]"
              style={inputStyle}
            />
          </div>

          <div className="flex flex-col gap-1.5 sm:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="clinic-review-url"
                className="text-xs font-semibold"
                style={{ color: "var(--text-secondary)" }}
              >
                Google Business Review URL
              </label>
              <Link
                href="/review"
                target="_blank"
                rel="noopener noreferrer"
                className="spatial-focus inline-flex min-h-9 items-center gap-1.5 rounded-full px-3.5 text-[11px] font-bold transition-colors hover:bg-[var(--surface-hover)]"
                style={{
                  backgroundColor: "var(--cat-imp-bg)",
                  color: "var(--cat-imp-text)",
                }}
              >
                <ShieldCheck size={13} strokeWidth={2.2} aria-hidden="true" />
                <span>Open Review Shield Preview</span>
              </Link>
            </div>
            <input
              id="clinic-review-url"
              type="url"
              inputMode="url"
              maxLength={STORE_LIMITS.reviewUrl}
              value={profile.googleReviewUrl}
              onChange={(event) =>
                updateProfile({ googleReviewUrl: event.target.value })
              }
              placeholder="https://g.page/r/…/review"
              className="spatial-focus min-h-11 rounded-[14px] px-3.5 font-mono text-[13px]"
              style={inputStyle}
            />
            <p className="text-[11px] leading-relaxed" style={{ color: "var(--text-tertiary)" }}>
              Opens in a new tab from the 4–5 star branch of /review. Leave empty to
              show a &ldquo;call reception&rdquo; fallback instead.
            </p>
          </div>
        </div>
      </section>

      {/* Reception QR Standee & Printable Assets */}
      <AdminQrStandeeCard />

      {/* Presentation Reset Control */}
      <section className="glass-1 flex flex-col gap-3.5 rounded-[22px] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex flex-col gap-1">
          <h2
            className="text-[15px] font-bold tracking-[-0.01em]"
            style={{ color: "var(--text-primary)" }}
          >
            Reset Demo Data
          </h2>
          <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
            Restore seeded queue counts, 4 Nagpur sample appointments, default
            rate card fees, slots, and clinic details for clean presentations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <AnimatePresence initial={false}>
            {resetSuccess ? (
              <motion.span
                key="reset-done"
                initial={reduced ? false : { opacity: 0, x: 6 }}
                animate={{ opacity: 1, x: 0 }}
                exit={reduced ? undefined : { opacity: 0 }}
                transition={reduced ? INSTANT : { duration: 0.2, ease: EASE }}
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold"
                style={{
                  backgroundColor: "var(--cat-rest-bg)",
                  color: isLight ? "#047857" : "#6EE7B7",
                }}
              >
                <CheckCircle2 size={14} strokeWidth={2.2} aria-hidden="true" />
                <span>Demo Data Restored</span>
              </motion.span>
            ) : null}
          </AnimatePresence>

          {confirmReset ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleConfirmReset}
                className="spatial-focus inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full px-4 text-xs font-bold text-white"
                style={{
                  background:
                    "linear-gradient(135deg, #F43F5E 0%, #E11D48 100%)",
                }}
              >
                <RotateCcw size={14} strokeWidth={2.2} aria-hidden="true" />
                <span>Confirm Reset</span>
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="spatial-focus inline-flex min-h-11 cursor-pointer items-center rounded-full px-4 text-xs font-semibold"
                style={{
                  backgroundColor: "var(--surface-inset-bg)",
                  color: "var(--text-secondary)",
                }}
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="spatial-focus inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full px-5 text-xs font-bold transition-colors hover:bg-rose-500/15 sm:w-auto"
              style={{
                backgroundColor: "rgba(244, 63, 94, 0.12)",
                color: isLight ? "#E11D48" : "#FB7185",
              }}
            >
              <RotateCcw size={15} strokeWidth={2.1} aria-hidden="true" />
              <span>Reset Demo Data</span>
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
