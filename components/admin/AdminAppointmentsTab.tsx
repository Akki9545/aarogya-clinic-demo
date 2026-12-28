"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  AlertCircle,
  CalendarClock,
  Check,
  HeartPulse,
  MessageCircle,
  Phone,
  Plus,
  Star,
  Trash2,
  UserPlus,
  X,
} from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { useClinicStore } from "@/components/ClinicStoreProvider";
import { useTheme } from "@/components/ThemeProvider";
import {
  BOOKING_TREATMENTS,
  buildPatientReplyWhatsAppHref,
} from "@/lib/booking";
import {
  APPOINTMENT_STATUSES,
  STORE_LIMITS,
  estimateTreatmentFee,
  type AppointmentRecord,
  type AppointmentStatus,
} from "@/lib/clinicStore";
import { EASE, INSTANT, SPRING } from "@/lib/motion";
import {
  quickSendShortcutFor,
  type QuickSendPrefill,
} from "@/lib/postOpGuides";
import { formatFeeINR } from "@/lib/rates";
import { buildSafeTelHref } from "@/lib/security";

type FilterStatus = "All" | AppointmentStatus;

const FILTER_OPTIONS: readonly FilterStatus[] = [
  "All",
  ...APPOINTMENT_STATUSES,
] as const;

interface AdminAppointmentsTabProps {
  /**
   * Optional handoff to the WhatsApp Quick Send composer. One-tap "Send Care
   * Guide" / "Request Feedback" rows call this with a pre-filled payload and
   * the console jumps to the Quick Send tab.
   */
  onQuickSend?: (prefill: QuickSendPrefill) => void;
}

/**
 * Admin Appointments Manager tab: filterable list across all workflow
 * statuses, 1-click status transitions, direct WhatsApp reply links, one-tap
 * "Send Care Guide" / "Request Feedback" shortcuts into the Quick Send
 * composer, and an inline "+ Add Walk-In Appointment" form.
 */
export function AdminAppointmentsTab({ onQuickSend }: AdminAppointmentsTabProps) {
  const { isLight } = useTheme();
  const {
    appointments,
    slots,
    procedures,
    profile,
    addAppointment,
    updateAppointmentStatus,
    deleteAppointment,
  } = useClinicStore();
  const reduced = useReducedMotion() === true;

  const [filter, setFilter] = useState<FilterStatus>("All");
  const [showWalkInForm, setShowWalkInForm] = useState<boolean>(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [patientName, setPatientName] = useState<string>("");
  const [patientPhone, setPatientPhone] = useState<string>("");
  const [treatment, setTreatment] = useState<string>(BOOKING_TREATMENTS[0]);
  const [dateLabel, setDateLabel] = useState<string>("Today");
  const [slotId, setSlotId] = useState<string>(slots[0]?.id ?? "m-1030");
  const [patientCount, setPatientCount] = useState<number>(1);
  const [status, setStatus] = useState<AppointmentStatus>("Confirmed");
  const [notes, setNotes] = useState<string>("");
  const [formError, setFormError] = useState<string | null>(null);

  const counts = useMemo(() => {
    const map: Record<FilterStatus, number> = {
      All: appointments.length,
      Pending: 0,
      Confirmed: 0,
      Completed: 0,
      Cancelled: 0,
    };
    for (const apt of appointments) {
      map[apt.status] += 1;
    }
    return map;
  }, [appointments]);

  const filteredAppointments = useMemo(() => {
    if (filter === "All") return appointments;
    return appointments.filter((apt) => apt.status === filter);
  }, [appointments, filter]);

  const treatmentChoices = useMemo(() => {
    const set = new Set<string>(BOOKING_TREATMENTS);
    for (const proc of procedures) {
      if (proc.title.en.trim()) set.add(proc.title.en.trim());
    }
    return Array.from(set);
  }, [procedures]);

  /**
   * Build a Quick Send prefill for the "Send Care Guide" 1-tap shortcut:
   * resolve the matching post-op / follow-up template for the appointment's
   * treatment and hand the patient's name + phone straight to the composer.
   */
  const buildCareGuidePrefill = (apt: AppointmentRecord): QuickSendPrefill => {
    const shortcut = quickSendShortcutFor(apt.treatment);
    if (shortcut) {
      return {
        patientName: apt.patientName,
        phone: apt.patientPhone,
        template: shortcut.template,
        procedure: shortcut.procedure,
      };
    }
    return {
      patientName: apt.patientName,
      phone: apt.patientPhone,
      template: "followup",
    };
  };

  /** Build a Quick Send prefill for the "Request Feedback" 1-tap shortcut. */
  const buildFeedbackPrefill = (apt: AppointmentRecord): QuickSendPrefill => ({
    patientName: apt.patientName,
    phone: apt.patientPhone,
    template: "review",
  });

  const getStatusStyle = (aptStatus: AppointmentStatus) => {
    if (aptStatus === "Confirmed") {
      return {
        bg: "var(--cat-rest-bg)",
        text: isLight ? "#047857" : "#6EE7B7",
        solid: "var(--grad-emerald)",
      };
    }
    if (aptStatus === "Completed") {
      return {
        bg: "var(--cat-diag-bg)",
        text: "var(--cat-diag-text)",
        solid: "var(--grad-brand)",
      };
    }
    if (aptStatus === "Cancelled") {
      return {
        bg: "rgba(244, 63, 94, 0.14)",
        text: isLight ? "#E11D48" : "#FB7185",
        solid: "linear-gradient(135deg, #F43F5E 0%, #E11D48 100%)",
      };
    }
    return {
      bg: isLight ? "rgba(245, 158, 11, 0.15)" : "rgba(245, 158, 11, 0.18)",
      text: isLight ? "#B45309" : "#FBBF24",
      solid: "linear-gradient(135deg, #F59E0B 0%, #D97706 100%)",
    };
  };

  const handleWalkInSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanName = patientName.trim();
    if (!cleanName) {
      setFormError("Enter the walk-in patient name before saving.");
      return;
    }

    const matchedSlot = slots.find((item) => item.id === slotId) ?? slots[0];
    addAppointment({
      patientName: cleanName,
      patientPhone: patientPhone.trim(),
      treatment,
      dateLabel: dateLabel.trim() || "Today",
      slotId: matchedSlot?.id ?? "walk-in",
      slotLabel: matchedSlot?.label ?? "Walk-In",
      patientCount,
      estimatedFee: estimateTreatmentFee(treatment, procedures, patientCount),
      status,
      source: "walk-in",
      notes: notes.trim() || "Added at reception desk",
    });

    setPatientName("");
    setPatientPhone("");
    setNotes("");
    setPatientCount(1);
    setStatus("Confirmed");
    setFormError(null);
    setShowWalkInForm(false);
    setFilter("All");
  };

  const inputStyle = {
    backgroundColor: "var(--surface-inset-bg)",
    borderTop: "1px solid var(--glass-1-spec)",
    boxShadow: "var(--surface-inset-shadow)",
    color: "var(--text-primary)",
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Toolbar: Filters + Add Walk-In CTA */}
      <div className="glass-1 flex flex-col gap-3.5 rounded-[22px] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div
          role="tablist"
          aria-label="Filter appointments by status"
          className="flex flex-wrap items-center gap-1.5"
        >
          {FILTER_OPTIONS.map((option) => {
            const active = filter === option;
            return (
              <motion.button
                key={option}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(option)}
                whileTap={reduced ? undefined : { scale: 0.96 }}
                transition={SPRING.pop}
                className="spatial-focus inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-colors"
                style={
                  active
                    ? {
                        background: "var(--grad-brand)",
                        color: "#FFFFFF",
                        boxShadow: "0 8px 20px -8px rgba(14, 165, 233, 0.52)",
                      }
                    : {
                        backgroundColor: "var(--surface-inset-bg)",
                        color: "var(--text-secondary)",
                      }
                }
              >
                <span>{option}</span>
                <span
                  className="inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1 font-mono text-[10px] font-bold tabular-nums"
                  style={{
                    backgroundColor: active
                      ? "rgba(255,255,255,0.22)"
                      : "var(--pill-track-bg)",
                    color: active ? "#FFFFFF" : "var(--text-tertiary)",
                  }}
                >
                  {counts[option]}
                </span>
              </motion.button>
            );
          })}
        </div>

        <motion.button
          type="button"
          onClick={() => {
            setShowWalkInForm((prev) => !prev);
            setFormError(null);
          }}
          whileTap={reduced ? undefined : { scale: 0.97 }}
          transition={SPRING.pop}
          className="cta-primary spatial-focus inline-flex min-h-11 w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full px-5 text-xs font-bold sm:w-auto sm:text-[13px]"
        >
          {showWalkInForm ? (
            <>
              <X size={16} strokeWidth={2.2} aria-hidden="true" />
              <span>Close Form</span>
            </>
          ) : (
            <>
              <UserPlus size={16} strokeWidth={2.2} aria-hidden="true" />
              <span>+ Add Walk-In Appointment</span>
            </>
          )}
        </motion.button>
      </div>

      {/* Inline Walk-In Form */}
      <AnimatePresence initial={false}>
        {showWalkInForm ? (
          <motion.form
            key="walk-in-form"
            onSubmit={handleWalkInSubmit}
            initial={reduced ? false : { opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? undefined : { opacity: 0, y: -8 }}
            transition={reduced ? INSTANT : { duration: 0.2, ease: EASE }}
            className="glass-1 flex flex-col gap-4 rounded-[22px] p-4 sm:p-6"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Plus
                  size={17}
                  strokeWidth={2.3}
                  style={{ color: "var(--accent-primary)" }}
                  aria-hidden="true"
                />
                <h2
                  className="text-[15px] font-bold"
                  style={{ color: "var(--text-primary)" }}
                >
                  New Walk-In Appointment
                </h2>
              </div>
              <span
                className="font-mono text-[11px] font-semibold tabular-nums"
                style={{ color: "var(--accent-indigo)" }}
              >
                Est.{" "}
                {formatFeeINR(
                  estimateTreatmentFee(treatment, procedures, patientCount),
                )}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="walkin-name"
                  className="text-xs font-semibold"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Patient Name *
                </label>
                <input
                  id="walkin-name"
                  type="text"
                  maxLength={STORE_LIMITS.patientName}
                  value={patientName}
                  onChange={(event) => {
                    setPatientName(event.target.value);
                    if (formError) setFormError(null);
                  }}
                  placeholder="e.g. Meera Bhosale"
                  className="spatial-focus min-h-11 rounded-[14px] px-3.5 text-sm"
                  style={inputStyle}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="walkin-phone"
                  className="text-xs font-semibold"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Phone / WhatsApp
                </label>
                <input
                  id="walkin-phone"
                  type="tel"
                  inputMode="tel"
                  maxLength={STORE_LIMITS.patientPhone}
                  value={patientPhone}
                  onChange={(event) => setPatientPhone(event.target.value)}
                  placeholder="+91 98XXX XXXXX"
                  className="spatial-focus min-h-11 rounded-[14px] px-3.5 font-mono text-sm tabular-nums placeholder:font-sans"
                  style={inputStyle}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="walkin-treatment"
                  className="text-xs font-semibold"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Treatment
                </label>
                <select
                  id="walkin-treatment"
                  value={treatment}
                  onChange={(event) => setTreatment(event.target.value)}
                  className="spatial-focus min-h-11 rounded-[14px] px-3.5 text-sm"
                  style={inputStyle}
                >
                  {treatmentChoices.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="walkin-date"
                  className="text-xs font-semibold"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Date Label
                </label>
                <input
                  id="walkin-date"
                  type="text"
                  maxLength={STORE_LIMITS.dateLabel}
                  value={dateLabel}
                  onChange={(event) => setDateLabel(event.target.value)}
                  placeholder="Today"
                  className="spatial-focus min-h-11 rounded-[14px] px-3.5 text-sm"
                  style={inputStyle}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="walkin-slot"
                  className="text-xs font-semibold"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Time Slot
                </label>
                <select
                  id="walkin-slot"
                  value={slotId}
                  onChange={(event) => setSlotId(event.target.value)}
                  className="spatial-focus min-h-11 rounded-[14px] px-3.5 text-sm"
                  style={inputStyle}
                >
                  {slots.map((slot) => (
                    <option key={slot.id} value={slot.id}>
                      {slot.label} ({slot.period})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="walkin-count"
                    className="text-xs font-semibold"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Patients
                  </label>
                  <select
                    id="walkin-count"
                    value={patientCount}
                    onChange={(event) =>
                      setPatientCount(Number(event.target.value))
                    }
                    className="spatial-focus min-h-11 rounded-[14px] px-3 text-sm"
                    style={inputStyle}
                  >
                    {[1, 2, 3, 4].map((num) => (
                      <option key={num} value={num}>
                        {num}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="walkin-status"
                    className="text-xs font-semibold"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Status
                  </label>
                  <select
                    id="walkin-status"
                    value={status}
                    onChange={(event) =>
                      setStatus(event.target.value as AppointmentStatus)
                    }
                    className="spatial-focus min-h-11 rounded-[14px] px-2.5 text-sm"
                    style={inputStyle}
                  >
                    {APPOINTMENT_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="walkin-notes"
                className="text-xs font-semibold"
                style={{ color: "var(--text-secondary)" }}
              >
                Reception Notes (Optional)
              </label>
              <input
                id="walkin-notes"
                type="text"
                maxLength={STORE_LIMITS.notes}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Area, complaint, or chair preference"
                className="spatial-focus min-h-11 rounded-[14px] px-3.5 text-sm"
                style={inputStyle}
              />
            </div>

            {formError ? (
              <p
                role="alert"
                className="flex items-center gap-1.5 text-xs font-semibold"
                style={{ color: isLight ? "#E11D48" : "#FB7185" }}
              >
                <AlertCircle size={14} strokeWidth={2.2} aria-hidden="true" />
                <span>{formError}</span>
              </p>
            ) : null}

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => {
                  setShowWalkInForm(false);
                  setFormError(null);
                }}
                className="spatial-focus inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full px-5 text-xs font-semibold"
                style={{
                  backgroundColor: "var(--surface-inset-bg)",
                  color: "var(--text-secondary)",
                }}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="cta-whatsapp spatial-focus inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-full px-5 text-xs font-bold"
              >
                <Check size={15} strokeWidth={2.4} aria-hidden="true" />
                <span>Save Walk-In</span>
              </button>
            </div>
          </motion.form>
        ) : null}
      </AnimatePresence>

      {/* Appointments List */}
      <div className="flex flex-col gap-3">
        {filteredAppointments.length === 0 ? (
          <div
            className="glass-1 rounded-[22px] p-8 text-center text-sm"
            style={{ color: "var(--text-secondary)" }}
          >
            No {filter === "All" ? "" : filter.toLowerCase() + " "}appointments
            found.
          </div>
        ) : (
          filteredAppointments.map((apt) => {
            const stStyle = getStatusStyle(apt.status);
            const whatsappHref = buildPatientReplyWhatsAppHref({
              patientPhone: apt.patientPhone,
              patientName: apt.patientName,
              treatment: apt.treatment,
              dateLabel: apt.dateLabel,
              slotLabel: apt.slotLabel,
              status: apt.status,
              clinicName: profile.clinicFullName,
              clinicPhone: profile.phoneDisplay,
            });
            const patientTelHref = apt.patientPhone
              ? buildSafeTelHref(apt.patientPhone)
              : null;
            const isConfirmingDelete = confirmDeleteId === apt.id;

            return (
              <motion.article
                key={apt.id}
                layout={!reduced}
                initial={reduced ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={reduced ? INSTANT : SPRING.entrance}
                className="glass-1 flex flex-col gap-3.5 rounded-[22px] p-4 sm:p-5"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex min-w-0 flex-col gap-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3
                        className="text-[15px] font-bold tracking-[-0.01em]"
                        style={{ color: "var(--text-primary)" }}
                      >
                        {apt.patientName}
                      </h3>
                      <span
                        className="rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.06em]"
                        style={{
                          backgroundColor: stStyle.bg,
                          color: stStyle.text,
                        }}
                      >
                        {apt.status}
                      </span>
                      <span
                        className="rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.05em]"
                        style={{
                          backgroundColor:
                            apt.source === "walk-in"
                              ? "var(--cat-imp-bg)"
                              : "var(--cat-diag-bg)",
                          color:
                            apt.source === "walk-in"
                              ? "var(--cat-imp-text)"
                              : "var(--cat-diag-text)",
                        }}
                      >
                        {apt.source === "walk-in" ? "Walk-In" : "Website"}
                      </span>
                    </div>

                    <div
                      className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      <span className="font-semibold">{apt.treatment}</span>
                      <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                        <CalendarClock
                          size={13}
                          strokeWidth={2}
                          aria-hidden="true"
                        />
                        {apt.dateLabel} &bull; {apt.slotLabel}
                      </span>
                      <span className="font-mono tabular-nums">
                        {apt.patientCount}{" "}
                        {apt.patientCount === 1 ? "Patient" : "Patients"}
                      </span>
                      {apt.patientPhone ? (
                        patientTelHref ? (
                          <a
                            href={patientTelHref}
                            className="spatial-focus inline-flex items-center gap-1 rounded font-mono tabular-nums hover:underline"
                            style={{ color: "var(--accent-primary)" }}
                          >
                            <Phone
                              size={12}
                              strokeWidth={2}
                              aria-hidden="true"
                            />
                            {apt.patientPhone}
                          </a>
                        ) : (
                          <span
                            className="inline-flex items-center gap-1 font-mono tabular-nums"
                            style={{ color: "var(--text-tertiary)" }}
                          >
                            <Phone
                              size={12}
                              strokeWidth={2}
                              aria-hidden="true"
                            />
                            {apt.patientPhone}
                          </span>
                        )
                      ) : null}
                    </div>

                    {apt.notes ? (
                      <p
                        className="text-xs leading-relaxed"
                        style={{ color: "var(--text-tertiary)" }}
                      >
                        {apt.notes}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex shrink-0 items-center justify-between gap-3 sm:flex-col sm:items-end sm:gap-1">
                    <span
                      className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em]"
                      style={{ color: "var(--text-tertiary)" }}
                    >
                      Est. Fee
                    </span>
                    <span
                      className="font-mono text-lg font-bold tabular-nums"
                      style={{ color: "var(--accent-indigo)" }}
                    >
                      {formatFeeINR(apt.estimatedFee)}
                    </span>
                  </div>
                </div>

                {/* 1-Click Status Updates + Quick WhatsApp Reply + Delete */}
                <div
                  className="flex flex-col gap-2.5 border-t pt-3 lg:flex-row lg:items-center lg:justify-between"
                  style={{ borderColor: "var(--surface-hairline)" }}
                >
                  <div className="flex flex-wrap items-center gap-1.5">
                    {APPOINTMENT_STATUSES.map((nextStatus) => {
                      const active = apt.status === nextStatus;
                      const style = getStatusStyle(nextStatus);
                      return (
                        <button
                          key={nextStatus}
                          type="button"
                          aria-pressed={active}
                          onClick={() =>
                            updateAppointmentStatus(apt.id, nextStatus)
                          }
                          className="spatial-focus inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full px-3.5 text-xs font-semibold transition-all"
                          style={
                            active
                              ? {
                                  background: style.solid,
                                  color: "#FFFFFF",
                                }
                              : {
                                  backgroundColor: "var(--surface-inset-bg)",
                                  color: "var(--text-secondary)",
                                }
                          }
                        >
                          {nextStatus}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {whatsappHref ? (
                      <a
                        href={whatsappHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="cta-whatsapp spatial-focus inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-full px-4 text-xs font-bold sm:flex-none"
                      >
                        <MessageCircle
                          size={14}
                          strokeWidth={2.2}
                          aria-hidden="true"
                        />
                        <span>WhatsApp Patient</span>
                      </a>
                    ) : (
                      <span
                        className="inline-flex min-h-11 items-center rounded-full px-3.5 text-xs font-medium"
                        style={{
                          backgroundColor: "var(--surface-inset-bg)",
                          color: "var(--text-tertiary)",
                        }}
                      >
                        No Phone Saved
                      </span>
                    )}

                    {onQuickSend ? (
                      <>
                        <button
                          type="button"
                          onClick={() => onQuickSend(buildCareGuidePrefill(apt))}
                          aria-label={`Send care guide to ${apt.patientName}`}
                          title="Pre-fill the Quick Send composer with a matching post-op care guide"
                          className="spatial-focus inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors sm:px-3.5"
                          style={{
                            backgroundColor: "var(--surface-inset-bg)",
                            color: "var(--accent-primary)",
                            borderTop: "1px solid var(--pill-track-spec)",
                          }}
                        >
                          <HeartPulse
                            size={14}
                            strokeWidth={2.1}
                            aria-hidden="true"
                          />
                          <span className="whitespace-nowrap">
                            Send Care Guide
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onQuickSend(buildFeedbackPrefill(apt))}
                          aria-label={`Request feedback from ${apt.patientName}`}
                          title="Pre-fill the Quick Send composer with a review shield message"
                          className="spatial-focus inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors sm:px-3.5"
                          style={{
                            backgroundColor: "var(--surface-inset-bg)",
                            color: "var(--accent-indigo)",
                            borderTop: "1px solid var(--pill-track-spec)",
                          }}
                        >
                          <Star
                            size={14}
                            strokeWidth={2.1}
                            aria-hidden="true"
                          />
                          <span className="whitespace-nowrap">
                            Request Feedback
                          </span>
                        </button>
                      </>
                    ) : null}

                    {isConfirmingDelete ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            deleteAppointment(apt.id);
                            setConfirmDeleteId(null);
                          }}
                          className="spatial-focus inline-flex min-h-11 cursor-pointer items-center rounded-full px-3.5 text-xs font-bold text-white"
                          style={{
                            background:
                              "linear-gradient(135deg, #F43F5E 0%, #E11D48 100%)",
                          }}
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="spatial-focus inline-flex min-h-11 cursor-pointer items-center rounded-full px-3 text-xs font-semibold"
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
                        onClick={() => setConfirmDeleteId(apt.id)}
                        aria-label={`Remove appointment for ${apt.patientName}`}
                        className="spatial-focus inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors hover:bg-rose-500/15"
                        style={{
                          backgroundColor: "var(--surface-inset-bg)",
                          color: isLight ? "#E11D48" : "#FB7185",
                        }}
                      >
                        <Trash2 size={15} strokeWidth={2} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              </motion.article>
            );
          })
        )}
      </div>
    </div>
  );
}
