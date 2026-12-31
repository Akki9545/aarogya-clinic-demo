"use client";

import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  CalendarCheck2,
  Check,
  Clock,
  Contact,
  Droplets,
  ExternalLink,
  Languages,
  MapPin,
  MessageCircle,
  Microscope,
  Moon,
  PackageCheck,
  Phone,
  ShieldCheck,
  Smile,
  Stethoscope,
  Sun,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useClinicStore } from "@/components/ClinicStoreProvider";
import { SiteMenuButton, SiteNavDrawer } from "@/components/SiteNavDrawer";
import { useTheme } from "@/components/ThemeProvider";
import { VoiceAgentWidget } from "@/components/VoiceAgentWidget";
import { STUDIO_LOCATION } from "@/lib/booking";
import { CARE_STERILIZATION_INDEX } from "@/lib/care";
import { buildTelHref, deriveDoctorInitials } from "@/lib/clinicStore";
import { INSTANT, SPRING } from "@/lib/motion";
import { buildSafeWhatsAppHref } from "@/lib/security";
import { downloadClinicVCard } from "@/lib/vcard";

interface SterilizationStage {
  stage: string;
  title: string;
  detail: string;
  icon: LucideIcon;
  bgVar: string;
  textVar: string;
}

const STERILIZATION_STAGES: readonly SterilizationStage[] = [
  {
    stage: "Stage 01",
    title: "Ultrasonic Cleaning",
    detail:
      "Every used instrument enters an enzymatic bath and high-frequency ultrasonic tank to dislodge microscopic debris before sterilization.",
    icon: Droplets,
    bgVar: "var(--cat-diag-bg)",
    textVar: "var(--cat-diag-text)",
  },
  {
    stage: "Stage 02",
    title: "Sealed Pouches",
    detail:
      "Dried tools are individually packed inside medical-grade peel pouches with color-changing chemical indicator strips.",
    icon: PackageCheck,
    bgVar: "var(--cat-imp-bg)",
    textVar: "var(--cat-imp-text)",
  },
  {
    stage: "Stage 03",
    title: "Class-B Vacuum Autoclave",
    detail:
      "European triple-vacuum fractionated steam cycles sterilize hollow handpieces, burs, and surgical implant trays thoroughly.",
    icon: ShieldCheck,
    bgVar: "var(--cat-rest-bg)",
    textVar: "var(--cat-rest-text)",
  },
  {
    stage: "Stage 04",
    title: "Biological Spore Audit",
    detail:
      "Routine spore-strip verification logs confirm chamber efficacy, keeping sterilization compliance audit-ready every week.",
    icon: Microscope,
    bgVar: "var(--cat-diag-bg)",
    textVar: "var(--cat-diag-text)",
  },
] as const;

const WEEKDAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

/** Format a 24-hour "HH:MM" string into readable 12-hour AM/PM copy. */
function formatTime12h(hhmm: string): string {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(hhmm.trim());
  if (!match) return hhmm;
  const hour24 = Number.parseInt(match[1], 10);
  const minute = match[2];
  const suffix = hour24 >= 12 ? "PM" : "AM";
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${hour12}:${minute} ${suffix}`;
}

/**
 * Live-synced About Doctor & Sterilization page (`/about`).
 * Reads Clinic Name, Lead Doctor Name, Qualification, Reg. No., Experience,
 * Address, Morning/Evening OPD Timings, Phone/WhatsApp, and `showTrustMetrics`
 * straight from `ClinicStoreProvider` so `/admin` changes reflect instantly
 * across open browser tabs.
 */
export function AboutClinicPage() {
  const { isLight, toggleTheme } = useTheme();
  const { profile, queueSchedule, compliance } = useClinicStore();
  const reduced = useReducedMotion() === true;

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const menuTriggerRef = useRef<HTMLButtonElement>(null);
  const savedTimerRef = useRef<number | null>(null);

  const closeDrawer = useCallback(() => {
    setIsDrawerOpen(false);
  }, []);

  const handleSaveContact = useCallback(() => {
    downloadClinicVCard(profile);
    setJustSaved(true);
    if (savedTimerRef.current !== null) {
      window.clearTimeout(savedTimerRef.current);
    }
    savedTimerRef.current = window.setTimeout(() => setJustSaved(false), 2000);
  }, [profile]);

  useEffect(() => {
    return () => {
      if (savedTimerRef.current !== null) {
        window.clearTimeout(savedTimerRef.current);
      }
    };
  }, []);

  const doctorInitials = useMemo(
    () => deriveDoctorInitials(profile.doctorName),
    [profile.doctorName],
  );
  const phoneHref = buildTelHref(profile.phoneDisplay);
  const whatsappHref = useMemo(
    () =>
      buildSafeWhatsAppHref(
        profile.whatsappNumber,
        "919545254085",
        `Hello ${profile.clinicFullName}, I would like to schedule a consultation with ${profile.doctorName}.`,
      ),
    [profile.whatsappNumber, profile.clinicFullName, profile.doctorName],
  );
  const closedDayLabel = useMemo(() => {
    if (queueSchedule.closedDays.length === 0) return "Open All Days";
    return queueSchedule.closedDays
      .map((day) => WEEKDAY_NAMES[day] ?? "")
      .filter(Boolean)
      .join(", ");
  }, [queueSchedule.closedDays]);

  const morningWindow = `${formatTime12h(queueSchedule.morningStart)} – ${formatTime12h(queueSchedule.morningEnd)}`;
  const eveningWindow = `${formatTime12h(queueSchedule.eveningStart)} – ${formatTime12h(queueSchedule.eveningEnd)}`;

  const emeraldText = isLight ? "#047857" : "#6EE7B7";
  const indigoText = isLight ? "#4338CA" : "#A5B4FC";
  const cardTransition = reduced ? INSTANT : SPRING.entrance;

  const backdrop = isLight
    ? "linear-gradient(180deg, #FFFFFF 0%, #F8FAFC 48%, #F4F7FB 100%)"
    : [
        "radial-gradient(62% 48% at 50% -10%, rgba(14,165,233,0.16) 0%, transparent 72%)",
        "radial-gradient(48% 42% at 88% 18%, rgba(79,70,229,0.16) 0%, transparent 68%)",
        "radial-gradient(44% 40% at 8% 76%, rgba(16,185,129,0.12) 0%, transparent 70%)",
      ].join(", ");

  return (
    <div className="relative isolate flex min-h-screen flex-col overflow-x-clip">
      {/* Dual-mode ambient backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
        style={{
          backgroundColor: isLight ? "#F8FAFC" : "#060B14",
          backgroundImage: backdrop,
        }}
      >
        <div
          className="absolute -left-24 top-[-6%] h-[380px] w-[380px] rounded-full blur-[96px]"
          style={{ background: "rgba(14, 165, 233, 0.18)" }}
        />
        <div
          className="absolute right-[-6%] top-[16%] h-[420px] w-[420px] rounded-full blur-[110px]"
          style={{ background: "rgba(16, 185, 129, 0.14)" }}
        />
      </div>

      {/* Compact sticky top navigation bar */}
      <header className="sticky top-0 z-40 px-2.5 pt-2.5 sm:px-4 sm:pt-3">
        <div className="glass-2 mx-auto flex max-w-[1040px] items-center justify-between gap-2 rounded-2xl px-2.5 py-1.5 sm:rounded-full sm:px-3.5 sm:py-2">
          <Link
            href="/"
            className="spatial-focus inline-flex min-h-11 min-w-0 shrink items-center gap-2 rounded-full px-2.5 text-xs font-semibold transition-colors hover:bg-[var(--surface-hover)] sm:px-3.5 sm:text-[13px]"
            style={{ color: "var(--text-primary)" }}
          >
            <ArrowLeft
              size={16}
              strokeWidth={2.2}
              className="shrink-0"
              style={{ color: "var(--accent-primary)" }}
              aria-hidden="true"
            />
            <span className="truncate">Back to Home</span>
          </Link>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <span
              className="hidden max-w-[180px] truncate text-xs font-semibold md:inline"
              style={{ color: "var(--text-secondary)" }}
            >
              {profile.clinicName}
            </span>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                isLight
                  ? "Switch to Spatial Dark mode"
                  : "Switch to Clinical Light mode"
              }
              aria-pressed={isLight}
              title={isLight ? "Clinical Light mode" : "Spatial Dark mode"}
              className="spatial-focus inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors hover:bg-[var(--surface-hover)]"
              style={{
                backgroundColor: "var(--pill-track-bg)",
                borderTop: "1px solid var(--pill-track-spec)",
                color: "var(--accent-primary)",
              }}
            >
              {isLight ? (
                <Sun size={18} strokeWidth={2} aria-hidden="true" />
              ) : (
                <Moon size={18} strokeWidth={2} aria-hidden="true" />
              )}
            </button>

            <SiteMenuButton
              open={isDrawerOpen}
              onClick={() => setIsDrawerOpen(true)}
              buttonRef={menuTriggerRef}
            />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto flex w-full min-w-0 max-w-[1040px] flex-1 flex-col gap-5 px-4 pt-5 pb-28 sm:gap-6 sm:px-5 sm:pt-7">
        {/* Section 1: Lead Clinician Profile & Philosophy */}
        <motion.section
          initial={reduced ? false : { opacity: 1, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={cardTransition}
          aria-labelledby="about-heading"
          className="glass-1 relative overflow-hidden rounded-[22px] p-4 sm:p-6 xl:p-7"
        >
          <div className="flex flex-col gap-6 md:flex-row md:items-start">
            {/* Avatar Monogram */}
            <div className="relative shrink-0 self-start">
              <div
                className="flex h-20 w-20 items-center justify-center rounded-[22px] font-mono text-2xl font-bold tracking-wide text-white sm:h-24 sm:w-24 sm:text-3xl"
                style={{
                  background: "var(--grad-indigo)",
                  boxShadow: "0 14px 28px -10px rgba(79, 70, 229, 0.5)",
                }}
                aria-hidden="true"
              >
                {doctorInitials}
              </div>
              <span
                className="absolute -bottom-1.5 -right-1.5 flex h-7 w-7 items-center justify-center rounded-full"
                style={{
                  background: "var(--grad-emerald)",
                  color: "#FFFFFF",
                  boxShadow: "0 0 0 3px var(--canvas-page)",
                }}
                title="Verified Dental Practitioner"
              >
                <BadgeCheck size={15} strokeWidth={2.4} aria-hidden="true" />
              </span>
            </div>

            {/* Clinician Bio & Philosophy */}
            <div className="flex min-w-0 flex-1 flex-col gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.1em]"
                  style={{
                    backgroundColor: "var(--cat-imp-bg)",
                    color: indigoText,
                  }}
                >
                  <Stethoscope size={12} strokeWidth={2.2} aria-hidden="true" />
                  <span>Lead Clinician</span>
                </span>
                <span
                  className="inline-flex items-center rounded-full px-3 py-1 font-mono text-[10px] font-semibold tabular-nums"
                  style={{
                    backgroundColor: "var(--cat-rest-bg)",
                    color: emeraldText,
                  }}
                >
                  Reg. No. {profile.registrationNumber}
                </span>
              </div>

              <div>
                <h1
                  id="about-heading"
                  className="text-[26px] font-bold leading-[1.12] tracking-[-0.025em] sm:text-[34px]"
                  style={{ color: "var(--text-primary)" }}
                >
                  {profile.doctorName}
                </h1>
                <p
                  className="mt-1 text-sm font-semibold sm:text-[15px]"
                  style={{ color: "var(--accent-primary)" }}
                >
                  {profile.doctorQualification}
                </p>
                <p
                  className="mt-0.5 font-mono text-xs font-medium"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {profile.clinicFullName} &bull; {profile.doctorExperience}
                </p>
              </div>

              <div
                className="rounded-[16px] p-3.5 sm:p-4"
                style={{
                  backgroundColor: "var(--surface-inset-bg)",
                  borderTop: "1px solid var(--surface-hairline)",
                }}
              >
                <p
                  className="font-mono text-[10px] font-bold uppercase tracking-[0.14em]"
                  style={{ color: "var(--text-tertiary)" }}
                >
                  Clinical Philosophy
                </p>
                <p
                  className="mt-1.5 max-w-[66ch] text-sm leading-relaxed"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Modern dentistry should feel calm, transparent, and
                  predictable. Every consultation at {profile.clinicName} starts
                  with clear digital diagnostics, gentle pain-control options,
                  and written treatment plans explained in English, Marathi, or
                  Hindi before any procedure begins.
                </p>
              </div>

              <div className="flex flex-wrap gap-2 pt-0.5">
                <span
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
                  style={{
                    backgroundColor: "var(--cat-diag-bg)",
                    color: "var(--cat-diag-text)",
                  }}
                >
                  <ShieldCheck size={13} strokeWidth={2.2} aria-hidden="true" />
                  <span>Conservative Evidence-Based Care</span>
                </span>
                <span
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
                  style={{
                    backgroundColor: "var(--cat-rest-bg)",
                    color: emeraldText,
                  }}
                >
                  <Languages size={13} strokeWidth={2.2} aria-hidden="true" />
                  <span>EN / मराठी / हिंदी Consultation</span>
                </span>
              </div>
            </div>
          </div>
        </motion.section>

        {/* Section 2: Conditional Trust Metrics Strip (strictly hidden when false) */}
        {compliance.showTrustMetrics ? (
          <motion.section
            initial={reduced ? false : { opacity: 1, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: "some" }}
            transition={cardTransition}
            aria-label="Clinical trust metrics"
            className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4"
          >
            <div className="glass-1 flex flex-col gap-1 rounded-[18px] p-4">
              <div className="flex items-center justify-between gap-2">
                <span
                  className="text-[11px] font-semibold"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Treated Smiles
                </span>
                <Smile
                  size={14}
                  strokeWidth={2.2}
                  style={{ color: indigoText }}
                  aria-hidden="true"
                />
              </div>
              <p
                className="font-mono text-2xl font-bold tabular-nums"
                style={{ color: "var(--text-primary)" }}
              >
                4,820+
              </p>
              <p
                className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em]"
                style={{ color: indigoText }}
              >
                Verified Cases
              </p>
            </div>

            <div className="glass-1 flex flex-col gap-1 rounded-[18px] p-4">
              <div className="flex items-center justify-between gap-2">
                <span
                  className="text-[11px] font-semibold"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Pain-Free Comfort
                </span>
                <ShieldCheck
                  size={14}
                  strokeWidth={2.2}
                  style={{ color: emeraldText }}
                  aria-hidden="true"
                />
              </div>
              <p
                className="font-mono text-2xl font-bold tabular-nums"
                style={{ color: emeraldText }}
              >
                99%
              </p>
              <p
                className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em]"
                style={{ color: "var(--text-tertiary)" }}
              >
                Patient Rating
              </p>
            </div>

            <div className="glass-1 flex flex-col gap-1 rounded-[18px] p-4">
              <div className="flex items-center justify-between gap-2">
                <span
                  className="text-[11px] font-semibold"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Recovery Satisfaction
                </span>
                <TrendingUp
                  size={14}
                  strokeWidth={2.2}
                  style={{ color: emeraldText }}
                  aria-hidden="true"
                />
              </div>
              <p
                className="font-mono text-2xl font-bold tabular-nums"
                style={{ color: "var(--text-primary)" }}
              >
                98.6%
              </p>
              <p
                className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em]"
                style={{ color: emeraldText }}
              >
                6-Month Trend
              </p>
            </div>

            <div className="glass-1 flex flex-col gap-1 rounded-[18px] p-4">
              <div className="flex items-center justify-between gap-2">
                <span
                  className="text-[11px] font-semibold"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Class-B Audit
                </span>
                <Microscope
                  size={14}
                  strokeWidth={2.2}
                  style={{ color: "var(--accent-primary)" }}
                  aria-hidden="true"
                />
              </div>
              <p
                className="font-mono text-2xl font-bold tabular-nums"
                style={{ color: "var(--accent-primary)" }}
              >
                {CARE_STERILIZATION_INDEX}%
              </p>
              <p
                className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em]"
                style={{ color: "var(--text-tertiary)" }}
              >
                Tray Compliance
              </p>
            </div>
          </motion.section>
        ) : null}

        {/* Section 3: 4-Stage Class-B Autoclave Sterilization Protocol */}
        <motion.section
          initial={reduced ? false : { opacity: 1, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: "some" }}
          transition={cardTransition}
          aria-labelledby="sterilization-protocol-heading"
          className="glass-1 flex flex-col gap-5 rounded-[22px] p-4 sm:p-6"
        >
          <div className="flex flex-col gap-1.5">
            <p
              className="font-mono text-[10px] font-bold uppercase tracking-[0.14em]"
              style={{ color: emeraldText }}
            >
              Hospital-Grade Infection Control
            </p>
            <h2
              id="sterilization-protocol-heading"
              className="text-xl font-bold tracking-[-0.02em] sm:text-2xl"
              style={{ color: "var(--text-primary)" }}
            >
              4-Stage Class-B Autoclave Sterilization Protocol
            </h2>
            <p
              className="max-w-[64ch] text-xs leading-relaxed sm:text-sm"
              style={{ color: "var(--text-secondary)" }}
            >
              Every reusable handpiece and surgical kit passes through four
              logged steps before returning to the operatory tray.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {STERILIZATION_STAGES.map((item, idx) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.stage}
                  className="relative flex flex-col gap-3 rounded-[18px] p-4"
                  style={{
                    backgroundColor: "var(--surface-inset-bg)",
                    borderTop: "1px solid var(--surface-hairline)",
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="grid h-10 w-10 shrink-0 place-items-center rounded-xl"
                      style={{
                        backgroundColor: item.bgVar,
                        color: item.textVar,
                      }}
                      aria-hidden="true"
                    >
                      <Icon size={19} strokeWidth={2.1} />
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span
                        className="font-mono text-[10px] font-bold uppercase tracking-[0.1em]"
                        style={{ color: "var(--text-tertiary)" }}
                      >
                        {item.stage}
                      </span>
                      {idx < STERILIZATION_STAGES.length - 1 ? (
                        <ArrowRight
                          size={13}
                          strokeWidth={2.2}
                          className="hidden lg:inline-block"
                          style={{ color: "var(--text-tertiary)" }}
                          aria-hidden="true"
                        />
                      ) : null}
                    </div>
                  </div>

                  <div>
                    <h3
                      className="text-sm font-bold leading-snug"
                      style={{ color: "var(--text-primary)" }}
                    >
                      {item.title}
                    </h3>
                    <p
                      className="mt-1.5 text-xs leading-relaxed"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      {item.detail}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </motion.section>

        {/* Section 4: Clinic Timings & Location Card */}
        <motion.section
          initial={reduced ? false : { opacity: 1, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: "some" }}
          transition={cardTransition}
          aria-labelledby="timings-location-heading"
          className="glass-1 grid grid-cols-1 gap-5 rounded-[22px] p-4 sm:p-6 lg:grid-cols-12"
        >
          <div className="flex flex-col gap-4 lg:col-span-6">
            <div>
              <p
                className="font-mono text-[10px] font-bold uppercase tracking-[0.14em]"
                style={{ color: "var(--accent-primary)" }}
              >
                OPD Schedule
              </p>
              <h2
                id="timings-location-heading"
                className="mt-1 text-xl font-bold tracking-[-0.02em]"
                style={{ color: "var(--text-primary)" }}
              >
                Clinic Timings &amp; Location
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div
                className="rounded-[14px] p-3.5"
                style={{
                  backgroundColor: "var(--surface-inset-bg)",
                  borderTop: "1px solid var(--surface-hairline)",
                }}
              >
                <p
                  className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.1em]"
                  style={{ color: "var(--accent-primary)" }}
                >
                  <Clock size={12} strokeWidth={2.2} aria-hidden="true" />
                  <span>Morning OPD</span>
                </p>
                <p
                  className="mt-1 font-mono text-xs font-bold tabular-nums sm:text-[13px]"
                  style={{ color: "var(--text-primary)" }}
                >
                  {morningWindow}
                </p>
              </div>

              <div
                className="rounded-[14px] p-3.5"
                style={{
                  backgroundColor: "var(--surface-inset-bg)",
                  borderTop: "1px solid var(--surface-hairline)",
                }}
              >
                <p
                  className="inline-flex items-center gap-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.1em]"
                  style={{ color: emeraldText }}
                >
                  <Clock size={12} strokeWidth={2.2} aria-hidden="true" />
                  <span>Evening OPD</span>
                </p>
                <p
                  className="mt-1 font-mono text-xs font-bold tabular-nums sm:text-[13px]"
                  style={{ color: "var(--text-primary)" }}
                >
                  {eveningWindow}
                </p>
              </div>
            </div>

            <div
              className="rounded-[14px] p-3.5 text-xs leading-relaxed"
              style={{
                backgroundColor: "var(--surface-inset-bg)",
                borderTop: "1px solid var(--surface-hairline)",
                color: "var(--text-secondary)",
              }}
            >
              <p className="font-semibold" style={{ color: "var(--text-primary)" }}>
                {profile.timings}
              </p>
              <p className="mt-0.5">{profile.sundayNote}</p>
              <p
                className="mt-1 font-mono text-[10px] font-semibold uppercase tracking-[0.08em]"
                style={{ color: "var(--text-tertiary)" }}
              >
                Regular Closed Day: {closedDayLabel}
              </p>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-4 lg:col-span-6">
            <div className="flex flex-col gap-3">
              <div className="flex items-start gap-3">
                <span
                  className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl"
                  style={{
                    backgroundColor: "var(--cat-diag-bg)",
                    color: "var(--cat-diag-text)",
                  }}
                  aria-hidden="true"
                >
                  <MapPin size={17} strokeWidth={2.1} />
                </span>
                <div className="min-w-0">
                  <p
                    className="font-mono text-[10px] font-bold uppercase tracking-[0.12em]"
                    style={{ color: "var(--text-tertiary)" }}
                  >
                    Clinic Address
                  </p>
                  <p
                    className="mt-0.5 text-sm font-semibold leading-relaxed"
                    style={{ color: "var(--text-primary)" }}
                  >
                    {profile.address}
                  </p>
                  <p
                    className="text-xs"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    {profile.locationShort}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <span
                  className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl"
                  style={{
                    backgroundColor: "var(--cat-rest-bg)",
                    color: emeraldText,
                  }}
                  aria-hidden="true"
                >
                  <Phone size={17} strokeWidth={2.1} />
                </span>
                <div className="min-w-0">
                  <p
                    className="font-mono text-[10px] font-bold uppercase tracking-[0.12em]"
                    style={{ color: "var(--text-tertiary)" }}
                  >
                    Phone &amp; WhatsApp
                  </p>
                  <a
                    href={phoneHref}
                    className="spatial-focus mt-0.5 inline-block font-mono text-sm font-bold tabular-nums hover:underline"
                    style={{ color: "var(--text-primary)" }}
                  >
                    {profile.phoneDisplay}
                  </a>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <a
                href={profile.googleMapsUrl || STUDIO_LOCATION.mapsHref}
                target="_blank"
                rel="noopener noreferrer"
                className="spatial-focus inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-xs font-semibold transition-colors hover:bg-[var(--surface-hover)]"
                style={{
                  backgroundColor: "var(--pill-active-bg)",
                  borderTop: "1px solid var(--pill-active-spec)",
                  color: "var(--accent-primary)",
                }}
              >
                <ExternalLink size={14} strokeWidth={2.1} aria-hidden="true" />
                <span>Open Google Maps</span>
              </a>

              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="spatial-focus inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-xs font-semibold text-white"
                style={{ background: "var(--grad-emerald)" }}
              >
                <MessageCircle size={14} strokeWidth={2.1} aria-hidden="true" />
                <span>WhatsApp Desk</span>
              </a>

              <Link
                href="/care"
                className="spatial-focus inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 text-xs font-semibold transition-colors hover:bg-[var(--surface-hover)]"
                style={{
                  backgroundColor: "var(--surface-inset-bg)",
                  borderTop: "1px solid var(--surface-hairline)",
                  color: "var(--text-secondary)",
                }}
              >
                <span>Post-Op Care Guides</span>
                <ArrowUpRight size={13} strokeWidth={2.1} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </motion.section>

        {/* Compact SEO Footer */}
        <footer
          aria-label="Clinic details"
          className="glass-1 flex flex-col items-center justify-between gap-2 rounded-[18px] px-4 py-3 text-center sm:flex-row sm:text-left"
        >
          <p
            className="text-xs font-semibold"
            style={{ color: "var(--text-primary)" }}
          >
            {profile.clinicFullName}
          </p>
          <p
            className="font-mono text-[11px]"
            style={{ color: "var(--text-secondary)" }}
          >
            {profile.locationShort} &bull; Reg. {profile.registrationNumber}
          </p>
        </footer>
      </main>

      {/* Sticky Action Bar: Book Consultation, Save Clinic Contact, Call Clinic */}
      <div
        className="fixed inset-x-0 bottom-0 z-40 px-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-4"
        aria-label="Clinic contact actions"
      >
        <div className="glass-2 mx-auto flex max-w-[820px] items-center gap-1.5 rounded-2xl p-2 sm:gap-2 sm:rounded-full sm:px-3">
          <Link
            href="/#book"
            className="cta-primary spatial-focus inline-flex min-h-11 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full px-2.5 text-[11px] font-bold sm:px-4 sm:text-[13px]"
          >
            <CalendarCheck2
              size={15}
              strokeWidth={2.2}
              className="shrink-0"
              aria-hidden="true"
            />
            <span className="truncate sm:hidden">Book</span>
            <span className="hidden whitespace-nowrap sm:inline">
              Book Consultation
            </span>
          </Link>

          <button
            type="button"
            onClick={handleSaveContact}
            className="spatial-focus inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full px-3 text-[11px] font-bold transition-colors hover:bg-[var(--surface-hover)] sm:px-4 sm:text-[13px]"
            style={{
              backgroundColor: "var(--pill-track-bg)",
              borderTop: "1px solid var(--pill-track-spec)",
              color: justSaved ? "var(--accent-emerald)" : "var(--text-primary)",
            }}
          >
            {justSaved ? (
              <Check size={15} strokeWidth={2.4} aria-hidden="true" />
            ) : (
              <Contact
                size={15}
                strokeWidth={2.1}
                style={{ color: "var(--accent-primary)" }}
                aria-hidden="true"
              />
            )}
            <span className="whitespace-nowrap sm:hidden">
              {justSaved ? "Saved" : "Save VCF"}
            </span>
            <span className="hidden whitespace-nowrap sm:inline">
              {justSaved ? "Contact Saved" : "Save Clinic Contact"}
            </span>
          </button>

          <a
            href={phoneHref}
            className="spatial-focus inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-full px-3 text-[11px] font-bold text-white sm:px-4 sm:text-[13px]"
            style={{
              background: "var(--grad-emerald)",
              boxShadow: "0 8px 20px -8px rgba(16, 185, 129, 0.5)",
            }}
          >
            <Phone size={15} strokeWidth={2.2} aria-hidden="true" />
            <span className="whitespace-nowrap sm:hidden">Call</span>
            <span className="hidden whitespace-nowrap sm:inline">
              Call Clinic
            </span>
          </a>
        </div>
      </div>

      <SiteNavDrawer
        open={isDrawerOpen}
        onClose={closeDrawer}
        returnFocusRef={menuTriggerRef}
      />

      {/* AI voice receptionist launcher (page keeps a sticky bottom bar on desktop) */}
      <VoiceAgentWidget stickyBarOnDesktop />
    </div>
  );
}
