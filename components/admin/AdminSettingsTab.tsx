"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Building2,
  CheckCircle2,
  Clock,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import { useState } from "react";
import { useClinicStore } from "@/components/ClinicStoreProvider";
import { useTheme } from "@/components/ThemeProvider";
import {
  SLOT_AVAILABILITY_OPTIONS,
  STORE_LIMITS,
  type SlotAvailability,
} from "@/lib/clinicStore";
import { EASE, INSTANT, SPRING } from "@/lib/motion";

const PERIODS = ["Morning", "Evening"] as const;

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
    updateSlotAvailability,
    updateProfile,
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
        </div>
      </section>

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
