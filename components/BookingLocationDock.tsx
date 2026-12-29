"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  AlertCircle,
  Calendar,
  CalendarCheck2,
  Car,
  CheckCircle2,
  Clock,
  ExternalLink,
  HeartPulse,
  Lock,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  Sparkles,
  Users,
} from "lucide-react";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ChangeEvent,
} from "react";
import { useClinicStore } from "@/components/ClinicStoreProvider";
import {
  CalendarTile,
  MorphActionButton,
  TactileStepper,
  type MorphStatus,
} from "@/components/MotionPrimitives";
import { SaveClinicContactButton } from "@/components/SaveClinicContactButton";
import { useTheme } from "@/components/ThemeProvider";
import {
  BOOKING_TREATMENTS,
  PATIENT_COUNT_MAX,
  PATIENT_COUNT_MIN,
  SSR_DATE_PILL_LABELS,
  STUDIO_ATTRIBUTION,
  STUDIO_LOCATION,
  buildBookingWhatsAppHref,
  buildUpcomingDates,
  getLocalDateKey,
  type BookingTreatment,
  type SlotPeriod,
} from "@/lib/booking";
import {
  STORE_LIMITS,
  buildTelHref,
  estimateTreatmentFee,
} from "@/lib/clinicStore";
import { EASE, INSTANT, SPRING } from "@/lib/motion";
import {
  OPD_BOOK_INTENT_EVENT,
  evaluateOpdQueue,
  findNextOpenDay,
  nextOpenDateLabel,
  type OpdBookIntentDetail,
} from "@/lib/opdTime";
import { isSafeWhatsAppUrl } from "@/lib/security";
import { TREATMENTS_SEO } from "@/lib/treatmentsSeo";
import { useIstClock } from "@/lib/useIstClock";

const DARK_PRIMARY = "#38BDF8";
const LIGHT_PRIMARY = "#0284C7";
const EMERALD_HEX = "#10B981";
const DARK_EMERALD_TEXT = "#34D399";
const LIGHT_EMERALD_TEXT = "#047857";
const AMBER_HEX = "#F59E0B";
const DARK_AMBER_TEXT = "#FBBF24";
const LIGHT_AMBER_TEXT = "#D97706";
const DARK_ROSE = "#FB7185";
const LIGHT_ROSE = "#E11D48";

const SLOT_PERIODS: readonly SlotPeriod[] = ["Morning", "Evening"];

const subscribeNoop = () => () => {};
const getClientDateKey = () => getLocalDateKey();
const getServerDateKey = () => "";

const subscribePopState = (onStoreChange: () => void) => {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("popstate", onStoreChange);
  return () => window.removeEventListener("popstate", onStoreChange);
};

const getClientTreatmentParam = (): BookingTreatment | null => {
  if (typeof window === "undefined") return null;
  const raw = new URLSearchParams(window.location.search).get("treatment");
  if (!raw) return null;
  const normalized = raw.trim().toLowerCase();
  return (
    BOOKING_TREATMENTS.find((item) => item.toLowerCase() === normalized) ?? null
  );
};

const getServerTreatmentParam = (): BookingTreatment | null => null;

/** Props for the Step 6 BookingLocationDock composite section. */
export interface BookingLocationDockProps {
  /** Initial selected treatment label (defaults to "Consultation"). */
  initialTreatment?: BookingTreatment;
  /** Initial patient/family count between 1 and 4 (defaults to 1). */
  initialPatientCount?: number;
}

/**
 * Architectural inline SVG map preview for Plot 14, Near Shankar Nagar Square,
 * Dharampeth, Nagpur. Uses CSS custom properties so it adapts cleanly to both
 * Spatial Dark and Clinical Light modes while honoring reduced motion.
 */
function DharampethStreetMap({
  accentHex,
  clinicName,
  locationShort,
  address,
  mapsHref,
  isLight,
  reduced,
}: {
  accentHex: string;
  clinicName: string;
  locationShort: string;
  address: string;
  mapsHref: string;
  isLight: boolean;
  reduced: boolean;
}) {
  const shortLocality = (locationShort.split(",")[0] ?? locationShort)
    .trim()
    .toUpperCase()
    .slice(0, 18);
  return (
    <div className="spatial-stage relative overflow-hidden rounded-[18px]">
      <svg
        viewBox="0 0 560 340"
        className="block h-[240px] w-full sm:h-[290px] lg:h-[320px]"
        role="img"
        aria-label={`Minimal architectural street map pinpointing ${clinicName} at ${address}`}
      >
        {/* Urban parcel blocks with soft multi-hue tonal shading */}
        <g>
          <rect x="26" y="24" width="128" height="72" rx="12" style={{ fill: "var(--map-block-a)" }} />
          <rect x="176" y="24" width="144" height="62" rx="12" style={{ fill: "var(--map-block-b)" }} />
          <rect x="348" y="24" width="96" height="84" rx="12" style={{ fill: "var(--map-block-a)" }} />
          <rect x="466" y="24" width="68" height="104" rx="12" style={{ fill: "var(--map-block-c)" }} />

          <rect x="26" y="122" width="118" height="84" rx="12" style={{ fill: "var(--map-block-b)" }} />
          <rect x="176" y="114" width="136" height="76" rx="12" style={{ fill: "var(--map-block-a)" }} />
          <rect x="348" y="132" width="104" height="66" rx="12" style={{ fill: "var(--map-block-c)" }} />
          <rect x="470" y="148" width="64" height="78" rx="12" style={{ fill: "var(--map-block-a)" }} />

          <rect x="26" y="232" width="138" height="82" rx="12" style={{ fill: "var(--map-block-c)" }} />
          <rect x="188" y="220" width="124" height="94" rx="12" style={{ fill: "var(--map-block-b)" }} />
          <rect x="348" y="222" width="104" height="92" rx="12" style={{ fill: "var(--map-block-a)" }} />
          <rect x="472" y="246" width="62" height="68" rx="12" style={{ fill: "var(--map-block-b)" }} />
        </g>

        {/* Secondary street lines */}
        <g
          fill="none"
          style={{ stroke: "var(--artwork-bone-stroke)" }}
          strokeWidth={1.5}
          strokeDasharray="4 6"
        >
          <path d="M 0 110 L 560 110" />
          <path d="M 0 214 L 560 214" />
          <path d="M 164 0 L 164 340" />
          <path d="M 456 0 L 456 340" />
        </g>

        {/* Primary arterial roads */}
        <g
          fill="none"
          style={{ stroke: "var(--map-road)" }}
          strokeWidth={15}
          strokeLinecap="round"
        >
          <path d="M -10 198 C 120 198, 220 202, 332 204 C 420 205, 490 216, 570 226" />
          <path d="M 332 -10 L 332 350" />
        </g>

        {/* Arterial center accent guidelines */}
        <g
          fill="none"
          stroke={accentHex}
          strokeOpacity={0.34}
          strokeWidth={1.5}
          strokeLinecap="round"
        >
          <path d="M -10 198 C 120 198, 220 202, 332 204 C 420 205, 490 216, 570 226" />
          <path d="M 332 -10 L 332 350" />
        </g>

        {/* Highlighted clinic plot block (Plot 14) */}
        <rect
          x="214"
          y="124"
          width="84"
          height="58"
          rx="10"
          fill={accentHex}
          fillOpacity={0.14}
          stroke={accentHex}
          strokeOpacity={0.55}
          strokeWidth={1.5}
        />

        {/* Subtle pedestrian path from Shankar Nagar Square to Plot 14 */}
        <path
          d="M 332 204 Q 290 196 256 156"
          fill="none"
          stroke={accentHex}
          strokeWidth={2}
          strokeDasharray="4 4"
          strokeOpacity={0.75}
        />

        {/* Shankar Nagar Square rotary junction */}
        <circle
          cx={332}
          cy={204}
          r={16}
          style={{
            fill: "var(--canvas-page)",
            stroke: "var(--artwork-stroke-muted)",
          }}
          strokeWidth={2}
        />
        <circle cx={332} cy={204} r={5} fill={accentHex} fillOpacity={0.75} />

        {/* Map Street Labels */}
        <g
          className="font-mono uppercase"
          style={{ fill: "var(--text-tertiary)" }}
          fontSize={9}
          letterSpacing={1.4}
        >
          <text x="34" y="188">
            NORTH AMBAZARI RD
          </text>
          <text
            x="352"
            y="72"
            transform="rotate(-90 352 72)"
            textAnchor="middle"
          >
            WEST HIGH COURT RD
          </text>
          <text x="358" y="218">
            SHANKAR NAGAR SQ
          </text>
          <text x="36" y="48">
            DHARAMPETH
          </text>
        </g>

        {/* Pulsing Studio Location Pin at Plot 14 */}
        <motion.circle
          cx={256}
          cy={152}
          r={14}
          fill="none"
          stroke={accentHex}
          strokeWidth={1.8}
          style={{ transformBox: "fill-box", transformOrigin: "center" }}
          animate={
            reduced
              ? { scale: 1.15, opacity: 0.45 }
              : { scale: [0.9, 2.35], opacity: [0.75, 0] }
          }
          transition={
            reduced
              ? INSTANT
              : { duration: 2.2, repeat: Infinity, ease: "easeOut" }
          }
        />
        <motion.circle
          cx={256}
          cy={152}
          r={10}
          fill={accentHex}
          fillOpacity={0.22}
          style={{ transformBox: "fill-box", transformOrigin: "center" }}
          animate={reduced ? undefined : { scale: [1, 1.18, 1] }}
          transition={
            reduced
              ? INSTANT
              : { duration: 2.2, repeat: Infinity, ease: "easeInOut" }
          }
        />
        <circle
          cx={256}
          cy={152}
          r={6}
          fill={accentHex}
          style={{ stroke: "var(--canvas-base)" }}
          strokeWidth={2.5}
        />

        {/* Crisp Callout Tag */}
        <g transform="translate(182, 84)">
          <rect
            x="0"
            y="0"
            width="142"
            height="36"
            rx="10"
            fill={isLight ? "#FFFFFF" : "#080F1C"}
            fillOpacity={0.94}
            stroke={accentHex}
            strokeOpacity={0.45}
            strokeWidth={1.1}
          />
          <text
            x="71"
            y="15"
            textAnchor="middle"
            className="font-sans"
            style={{ fill: "var(--text-primary)" }}
            fontSize={10.5}
            fontWeight={600}
          >
            {clinicName}
          </text>
          <text
            x="71"
            y="27"
            textAnchor="middle"
            className="font-mono"
            fill={accentHex}
            fontSize={8.5}
            fontWeight={600}
          >
            {shortLocality || "STUDIO LOCATION"}
          </text>
        </g>
      </svg>

      {/* Bottom Map Metadata Overlay */}
      <div className="pointer-events-none absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-between gap-2">
        <span
          className="glass-2 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[10px] font-medium tabular-nums"
          style={{ color: "var(--text-primary)" }}
        >
          <Navigation
            size={11}
            strokeWidth={2.2}
            style={{ color: "var(--accent-primary)" }}
            aria-hidden="true"
          />
          {STUDIO_LOCATION.coordinates}
        </span>

        <a
          href={mapsHref}
          target="_blank"
          rel="noopener noreferrer"
          className="glass-2 spatial-focus pointer-events-auto inline-flex min-h-11 items-center gap-1.5 rounded-full px-3.5 py-2 text-[11px] font-semibold transition-transform hover:scale-[1.02]"
          style={{ color: "var(--accent-primary)" }}
        >
          <span>Directions</span>
          <ExternalLink size={12} strokeWidth={2} aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}

/**
 * Step 6 Smart WhatsApp Appointment Dock (#book), Spatial Location Card
 * (#location), and floating Studio Attribution Pill.
 * Showcases CalendarTile, TactileStepper, and MorphActionButton with full
 * Spatial Dark / Clinical Light support, inline validation, and 360px safety.
 */
export function BookingLocationDock({
  initialTreatment = BOOKING_TREATMENTS[0],
  initialPatientCount = 1,
}: BookingLocationDockProps) {
  const { isLight } = useTheme();
  const { slots, profile, procedures, queueSchedule, addAppointment } =
    useClinicStore();
  const reduced = useReducedMotion() === true;

  // Hydration-safe local date lookup: empty string during SSR/prerender
  // prevents Next.js 16 cacheComponents warnings and timezone mismatches.
  const todayKey = useSyncExternalStore(
    subscribeNoop,
    getClientDateKey,
    getServerDateKey,
  );

  const dateOptions = useMemo(
    () => (todayKey ? buildUpcomingDates(todayKey) : []),
    [todayKey],
  );

  const [userDateIndex, setUserDateIndex] = useState<number | null>(null);
  const [userSlotId, setUserSlotId] = useState<string | null>(null);

  // Smart Live Queue OPD date/slot alignment:
  // - pre_open / open / force_open -> Today (index 0)
  // - break -> Today (index 0) with Evening slots pre-selected
  // - after_hours / weekly_off / force_closed -> next open weekday
  const istNow = useIstClock();
  const opdSnapshot = useMemo(
    () => evaluateOpdQueue(queueSchedule, istNow),
    [queueSchedule, istNow],
  );
  const opdNeedsNextOpenDay = opdSnapshot.bookingTarget === "next_open_day";
  const opdAutoIndex = useMemo(() => {
    if (!opdNeedsNextOpenDay || dateOptions.length === 0) return null;
    // Map the next-open weekday (strictly after today) to the first matching
    // index >= 1 within the 5 available date options.
    const nextWeekday = findNextOpenDay(queueSchedule.closedDays, istNow);
    const targetIndex = dateOptions.findIndex((item, idx) => {
      if (idx === 0) return false;
      const [year, month, day] = item.key.split("-").map(Number);
      const candidate = new Date(year, month - 1, day);
      return candidate.getDay() === nextWeekday;
    });
    return targetIndex > 0 ? targetIndex : null;
  }, [opdNeedsNextOpenDay, dateOptions, queueSchedule.closedDays, istNow]);
  const opdAutoLabel = useMemo(
    () =>
      opdNeedsNextOpenDay && opdAutoIndex !== null
        ? nextOpenDateLabel(queueSchedule.closedDays, istNow)
        : null,
    [opdNeedsNextOpenDay, opdAutoIndex, queueSchedule.closedDays, istNow],
  );

  // Clicking the header schedule pill BOOK CTA resets manual overrides so the
  // exact phase target (Today, Today Evening, or next open weekday) is active.
  useEffect(() => {
    const handleBookIntent = (event: Event) => {
      if (!(event instanceof CustomEvent)) return;
      const detail = event.detail as Partial<OpdBookIntentDetail> | null;
      if (
        !detail ||
        (detail.target !== "today" && detail.target !== "next_open_day")
      ) {
        return;
      }
      setUserDateIndex(null);
      if (
        detail.preferredPeriod === "Evening" ||
        detail.preferredPeriod === "Morning"
      ) {
        setUserSlotId(null);
      }
    };
    window.addEventListener(OPD_BOOK_INTENT_EVENT, handleBookIntent);
    return () => {
      window.removeEventListener(OPD_BOOK_INTENT_EVENT, handleBookIntent);
    };
  }, []);

  const selectedDateIndex = userDateIndex ?? (opdAutoIndex ?? 0);
  const dateHintBadge = useMemo(() => {
    if (userDateIndex !== null) return null;
    if (opdAutoIndex !== null && opdAutoLabel) {
      return {
        key: "opd-autoselect-next",
        text: `Auto-set to ${opdAutoLabel}`,
        bg: "var(--cat-rest-bg)",
        color: isLight ? LIGHT_EMERALD_TEXT : DARK_EMERALD_TEXT,
      };
    }
    if (opdSnapshot.phase === "pre_open" && opdSnapshot.bannerLabel) {
      return {
        key: "opd-autoselect-preopen",
        text: opdSnapshot.bannerLabel,
        bg: isLight ? "rgba(14, 165, 233, 0.12)" : "rgba(14, 165, 233, 0.18)",
        color: isLight ? LIGHT_PRIMARY : DARK_PRIMARY,
      };
    }
    if (opdSnapshot.phase === "break") {
      return {
        key: "opd-autoselect-break",
        text: "Today • Evening slots",
        bg: isLight ? "rgba(245, 158, 11, 0.14)" : "rgba(245, 158, 11, 0.18)",
        color: isLight ? LIGHT_AMBER_TEXT : DARK_AMBER_TEXT,
      };
    }
    return null;
  }, [
    userDateIndex,
    opdAutoIndex,
    opdAutoLabel,
    opdSnapshot.phase,
    opdSnapshot.bannerLabel,
    isLight,
  ]);

  const handleOpdDateSelect = useCallback(
    (index: number) => {
      setUserDateIndex(index);
    },
    [],
  );

  // Safely pre-select treatment from optional `?treatment=` query parameter
  // on client mount without triggering Next.js Suspense or hydration errors.
  const urlTreatment = useSyncExternalStore(
    subscribePopState,
    getClientTreatmentParam,
    getServerTreatmentParam,
  );
  const [patientCount, setPatientCount] = useState<number>(initialPatientCount);
  const [selectedTreatment, setSelectedTreatment] =
    useState<BookingTreatment | null>(null);
  const treatment: BookingTreatment =
    selectedTreatment ?? urlTreatment ?? initialTreatment;
  const [patientName, setPatientName] = useState<string>("");
  const [patientPhone, setPatientPhone] = useState<string>("");
  const [nameError, setNameError] = useState<string | null>(null);
  const [submitState, setSubmitState] = useState<MorphStatus>("idle");
  const [submittedHref, setSubmittedHref] = useState<string>("");

  const nameInputRef = useRef<HTMLInputElement>(null);
  const pendingHrefRef = useRef<string>("");
  const bookingSavedRef = useRef<boolean>(false);

  const accentHex = isLight ? LIGHT_PRIMARY : DARK_PRIMARY;
  const emeraldTextHex = isLight ? LIGHT_EMERALD_TEXT : DARK_EMERALD_TEXT;
  const amberTextHex = isLight ? LIGHT_AMBER_TEXT : DARK_AMBER_TEXT;
  const roseHex = isLight ? LIGHT_ROSE : DARK_ROSE;
  const phoneHref = buildTelHref(profile.phoneDisplay);

  const openSlots = useMemo(
    () => slots.filter((item) => item.availability !== "Full"),
    [slots],
  );
  const hasOpenSlot = openSlots.length > 0;
  const activeDate = dateOptions[selectedDateIndex] ?? null;
  const activeSlot = useMemo(() => {
    if (userSlotId) {
      const requested = slots.find((item) => item.id === userSlotId);
      if (requested && requested.availability !== "Full") return requested;
    }
    if (
      opdSnapshot.phase === "break" &&
      opdSnapshot.preferredPeriod === "Evening"
    ) {
      const eveningOpen = openSlots.find((item) => item.period === "Evening");
      if (eveningOpen) return eveningOpen;
    }
    const defaultMorning = slots.find((item) => item.id === "m-1030");
    if (defaultMorning && defaultMorning.availability !== "Full") {
      return defaultMorning;
    }
    return openSlots[0] ?? slots[0];
  }, [slots, openSlots, userSlotId, opdSnapshot.phase, opdSnapshot.preferredPeriod]);
  const dateSummaryText =
    activeDate?.summaryLabel ?? SSR_DATE_PILL_LABELS[selectedDateIndex];
  const patientCountLabel =
    patientCount === 1 ? "1 Patient" : `${patientCount} Patients`;

  const liveWhatsappHref = useMemo(
    () =>
      buildBookingWhatsAppHref({
        patientName,
        patientPhone,
        treatment,
        dateLabel: dateSummaryText,
        slotLabel: activeSlot?.label ?? "Next Available",
        patientCount,
        whatsappNumber: profile.whatsappNumber,
        clinicName: profile.clinicFullName,
      }),
    [
      patientName,
      patientPhone,
      treatment,
      dateSummaryText,
      activeSlot?.label,
      patientCount,
      profile.whatsappNumber,
      profile.clinicFullName,
    ],
  );

  const handleNameChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      const next = event.target.value;
      setPatientName(next);
      if (nameError && next.trim().length > 0) {
        setNameError(null);
      }
    },
    [nameError],
  );

  const validateBeforeSubmit = useCallback((): boolean => {
    const trimmed = patientName.trim();
    if (!trimmed) {
      setNameError("Please enter the patient's name to reserve this slot.");
      nameInputRef.current?.focus();
      return false;
    }

    if (!hasOpenSlot || !activeSlot || activeSlot.availability === "Full") {
      setNameError(
        "All time slots are currently full. Please call the clinic or check back shortly.",
      );
      return false;
    }

    setNameError(null);

    // Save the appointment to the live clinic store BEFORE opening WhatsApp.
    if (!bookingSavedRef.current) {
      bookingSavedRef.current = true;
      addAppointment({
        patientName: trimmed,
        patientPhone: patientPhone.trim(),
        treatment,
        dateLabel: dateSummaryText,
        slotId: activeSlot.id,
        slotLabel: activeSlot.label,
        patientCount,
        estimatedFee: estimateTreatmentFee(treatment, procedures, patientCount),
        status: "Pending",
        source: "website",
        notes: "Booked online via WhatsApp dock",
      });
    }

    const href = buildBookingWhatsAppHref({
      patientName: trimmed,
      patientPhone,
      treatment,
      dateLabel: dateSummaryText,
      slotLabel: activeSlot.label,
      patientCount,
      whatsappNumber: profile.whatsappNumber,
      clinicName: profile.clinicFullName,
    });
    pendingHrefRef.current = href;
    setSubmittedHref(href);
    return true;
  }, [
    patientName,
    hasOpenSlot,
    activeSlot,
    addAppointment,
    patientPhone,
    treatment,
    dateSummaryText,
    patientCount,
    procedures,
    profile.whatsappNumber,
    profile.clinicFullName,
  ]);

  const handleBookingComplete = useCallback(() => {
    const targetHref = pendingHrefRef.current || liveWhatsappHref;
    setSubmittedHref(targetHref);
    bookingSavedRef.current = false;
    if (isSafeWhatsAppUrl(targetHref)) {
      window.open(targetHref, "_blank", "noopener,noreferrer");
    }
  }, [liveWhatsappHref]);

  const pillTransition = reduced ? INSTANT : SPRING.entrance;
  const cardTransition = reduced ? INSTANT : SPRING.entrance;

  return (
    <div className="flex flex-col gap-5 sm:gap-6">
      {/* =====================================================================
       * Part A — Smart WhatsApp Appointment Dock (#book)
       * =================================================================== */}
      <section
        id="book"
        aria-labelledby="heading-book"
        className="scroll-mt-32 xl:scroll-mt-24"
      >
        <motion.div
          initial={reduced ? false : { opacity: 1, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: "some" }}
          transition={cardTransition}
          className="glass-1 flex flex-col gap-5 rounded-[20px] p-4 sm:gap-6 sm:p-6 xl:p-7"
        >
          {/* Header */}
          <div className="flex flex-col gap-3">
            <div
              className="inline-flex w-fit max-w-full items-center gap-2 rounded-2xl px-3.5 py-1.5 sm:rounded-full"
              style={{
                background: isLight
                  ? "linear-gradient(135deg, rgba(209,250,229,0.82) 0%, rgba(224,242,254,0.82) 100%)"
                  : "linear-gradient(135deg, rgba(16,185,129,0.18) 0%, rgba(14,165,233,0.16) 100%)",
                boxShadow: "inset 0 1px 0 rgba(255,255,255,0.45)",
              }}
            >
              <CalendarCheck2
                size={14}
                strokeWidth={2.2}
                className="shrink-0"
                style={{ color: emeraldTextHex }}
                aria-hidden="true"
              />
              <span
                className="font-mono text-[10px] font-semibold uppercase tracking-[0.06em] sm:text-[11px] sm:tracking-[0.09em]"
                style={{ color: "var(--text-primary)" }}
              >
                INSTANT WHATSAPP APPOINTMENT DOCK
              </span>
            </div>

            <div className="flex flex-col gap-1.5">
              <h2
                id="heading-book"
                className="text-[24px] font-bold leading-[1.15] tracking-[-0.025em] sm:text-[32px] xl:text-[36px]"
                style={{ color: "var(--text-primary)" }}
              >
                Reserve Your{" "}
                <span className="text-gradient-brand">
                  Chair Slot
                </span>
              </h2>
              <p
                className="max-w-[60ch] text-sm leading-relaxed sm:text-[15px]"
                style={{ color: "var(--text-secondary)" }}
              >
                Pick your preferred day, treatment, and time window. Your
                formatted booking details open straight in WhatsApp for instant
                reception confirmation.
              </p>
            </div>
          </div>

          {/* Balanced 2-Column Cockpit Grid */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 lg:gap-7">
            {/* Left Column: Date + CalendarTile, Patient Stepper, Treatments */}
            <div className="flex flex-col gap-5">
              {/* Date Selector with Flip-Animated CalendarTile */}
              <div
                className="flex flex-col gap-4 rounded-[18px] p-4"
                style={{
                  backgroundColor: "var(--surface-inset-bg)",
                  borderTop: "1px solid var(--surface-hairline)",
                  boxShadow: "var(--surface-inset-shadow)",
                }}
              >
                <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
                  {/* CalendarTile synced to selected date */}
                  <div className="shrink-0">
                    {activeDate ? (
                      <CalendarTile
                        month={activeDate.monthShort}
                        day={activeDate.dayNumber}
                        size={104}
                        accent={accentHex}
                      />
                    ) : (
                      <div
                        className="flex h-[104px] w-[104px] flex-col items-center justify-center gap-1 rounded-2xl"
                        style={{
                          backgroundColor: "var(--glass-2-bg)",
                          borderTop: "1px solid var(--glass-2-spec)",
                          boxShadow: "var(--glass-2-shadow)",
                        }}
                      >
                        <Calendar
                          size={22}
                          strokeWidth={1.9}
                          style={{ color: "var(--accent-primary)" }}
                          aria-hidden="true"
                        />
                        <span
                          className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em]"
                          style={{ color: "var(--text-secondary)" }}
                        >
                          {SSR_DATE_PILL_LABELS[selectedDateIndex]}
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex min-w-0 flex-1 flex-col gap-2.5">
                    <div>
                      <p
                        className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em]"
                        style={{ color: "var(--text-tertiary)" }}
                      >
                        Preferred Date
                      </p>
                      <p
                        className="mt-0.5 text-sm font-semibold"
                        style={{ color: "var(--text-primary)" }}
                      >
                        {dateSummaryText}
                      </p>
                      <AnimatePresence initial={false}>
                        {dateHintBadge ? (
                          <motion.span
                            key={dateHintBadge.key}
                            initial={reduced ? false : { opacity: 0, y: -2 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={reduced ? undefined : { opacity: 0 }}
                            transition={
                              reduced ? INSTANT : { duration: 0.16, ease: EASE }
                            }
                            className="mt-1 inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.06em]"
                            style={{
                              backgroundColor: dateHintBadge.bg,
                              color: dateHintBadge.color,
                            }}
                          >
                            <CalendarCheck2
                              size={11}
                              strokeWidth={2.3}
                              aria-hidden="true"
                            />
                            <span>{dateHintBadge.text}</span>
                          </motion.span>
                        ) : null}
                      </AnimatePresence>
                    </div>

                    <div
                      role="radiogroup"
                      aria-label="Choose appointment date"
                      className="flex flex-wrap gap-1.5"
                    >
                      {(dateOptions.length > 0
                        ? dateOptions.map((item) => item.pillLabel)
                        : [...SSR_DATE_PILL_LABELS]
                      ).map((label, idx) => {
                        const isActive = idx === selectedDateIndex;
                        return (
                          <motion.button
                            key={idx}
                            type="button"
                            role="radio"
                            aria-checked={isActive}
                            onClick={() => handleOpdDateSelect(idx)}
                            whileTap={reduced ? undefined : { scale: 0.96 }}
                            transition={SPRING.pop}
                            className="spatial-focus relative inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full px-3 py-2 text-xs font-semibold transition-colors"
                            style={{
                              backgroundColor: "var(--pill-track-bg)",
                              borderTop: "1px solid var(--surface-hairline)",
                            }}
                          >
                            {isActive ? (
                              <motion.span
                                layoutId="booking-date-pill"
                                transition={pillTransition}
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-0 rounded-full"
                                style={{
                                  background: "var(--grad-brand)",
                                  boxShadow: "0 8px 20px -6px rgba(14, 165, 233, 0.5)",
                                }}
                              />
                            ) : null}
                            <span
                              className="relative z-10 whitespace-nowrap"
                              style={{
                                color: isActive
                                  ? "#FFFFFF"
                                  : "var(--text-secondary)",
                              }}
                            >
                              {label}
                            </span>
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* Patients / Family Count with TactileStepper */}
              <div
                className="flex flex-wrap items-center justify-between gap-3 rounded-[18px] p-4"
                style={{
                  backgroundColor: "var(--surface-inset-bg)",
                  borderTop: "1px solid var(--surface-hairline)",
                  boxShadow: "var(--surface-inset-shadow)",
                }}
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className="grid h-10 w-10 shrink-0 place-items-center rounded-xl"
                    style={{
                      backgroundColor: "var(--pill-active-bg)",
                      color: "var(--accent-primary)",
                    }}
                    aria-hidden="true"
                  >
                    <Users size={18} strokeWidth={2} />
                  </span>
                  <div>
                    <p
                      className="text-sm font-semibold"
                      style={{ color: "var(--text-primary)" }}
                    >
                      {patientCountLabel}
                    </p>
                    <p
                      className="text-xs"
                      style={{ color: "var(--text-tertiary)" }}
                    >
                      Family slots held together (1–4)
                    </p>
                  </div>
                </div>

                <TactileStepper
                  value={patientCount}
                  onChange={setPatientCount}
                  min={PATIENT_COUNT_MIN}
                  max={PATIENT_COUNT_MAX}
                  step={1}
                  accent={accentHex}
                />
              </div>

              {/* Treatment Selector Pills with layoutId Highlight */}
              <div className="flex flex-col gap-2.5">
                <span
                  className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em]"
                  style={{ color: "var(--text-tertiary)" }}
                >
                  Select Treatment or Scan
                </span>
                <div
                  role="radiogroup"
                  aria-label="Select dental treatment"
                  className="flex flex-wrap gap-2"
                >
                  {BOOKING_TREATMENTS.map((item) => {
                    const isActive = item === treatment;
                    return (
                      <motion.button
                        key={item}
                        type="button"
                        role="radio"
                        aria-checked={isActive}
                        onClick={() => setSelectedTreatment(item)}
                        whileTap={reduced ? undefined : { scale: 0.96 }}
                        transition={SPRING.pop}
                        className="spatial-focus relative inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full px-3.5 py-2 text-xs font-semibold transition-colors sm:text-[13px]"
                        style={{
                          backgroundColor: "var(--surface-inset-bg)",
                          borderTop: "1px solid var(--surface-hairline)",
                        }}
                      >
                        {isActive ? (
                          <motion.span
                            layoutId="booking-treatment-pill"
                            transition={pillTransition}
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 rounded-full"
                            style={{
                              background: "var(--grad-brand)",
                              boxShadow: "0 8px 20px -6px rgba(14, 165, 233, 0.5)",
                            }}
                          />
                        ) : null}
                        <span
                          className="relative z-10 whitespace-nowrap"
                          style={{
                            color: isActive
                              ? "#FFFFFF"
                              : "var(--text-secondary)",
                          }}
                        >
                          {item}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right Column: Time Slots, Inputs, Live Summary & Morph CTA */}
            <div className="flex flex-col gap-5">
              {/* Morning & Evening Time Slot Chips */}
              <div className="flex flex-col gap-3">
                <span
                  className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em]"
                  style={{ color: "var(--text-tertiary)" }}
                >
                  Choose Time Window
                </span>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {SLOT_PERIODS.map((period) => {
                    const periodSlots = slots.filter(
                      (slot) => slot.period === period,
                    );
                    return (
                      <div key={period} className="flex flex-col gap-2">
                        <span
                          className="text-xs font-medium"
                          style={{ color: "var(--text-secondary)" }}
                        >
                          {period}
                        </span>
                        <div className="grid grid-cols-2 gap-2 sm:grid-cols-1">
                          {periodSlots.map((slot) => {
                            const isFull = slot.availability === "Full";
                            const isLimited =
                              slot.availability === "1 left" ||
                              slot.availability === "2 left";
                            const isActive =
                              !isFull && activeSlot?.id === slot.id;
                            const dotColor = isFull
                              ? roseHex
                              : isLimited
                                ? AMBER_HEX
                                : EMERALD_HEX;
                            const statusTextColor = isFull
                              ? roseHex
                              : isLimited
                                ? amberTextHex
                                : emeraldTextHex;
                            return (
                              <motion.button
                                key={slot.id}
                                type="button"
                                aria-pressed={isActive}
                                disabled={isFull}
                                onClick={() => setUserSlotId(slot.id)}
                                whileTap={
                                  reduced || isFull ? undefined : { scale: 0.97 }
                                }
                                transition={SPRING.pop}
                                className={`spatial-focus relative flex min-h-12 flex-col items-start justify-center rounded-[16px] px-3 py-2 text-left sm:flex-row sm:items-center sm:justify-between sm:px-3.5 ${
                                  isFull
                                    ? "cursor-not-allowed opacity-60"
                                    : "cursor-pointer"
                                }`}
                                style={{
                                  backgroundColor: "var(--surface-inset-bg)",
                                }}
                              >
                                {isActive ? (
                                  <motion.span
                                    layoutId="booking-slot-chip"
                                    transition={pillTransition}
                                    aria-hidden="true"
                                    className="pointer-events-none absolute inset-0 rounded-[16px]"
                                    style={{
                                      background: isLight
                                        ? "linear-gradient(135deg, rgba(16,185,129,0.14) 0%, rgba(14,165,233,0.14) 100%)"
                                        : "linear-gradient(135deg, rgba(16,185,129,0.22) 0%, rgba(14,165,233,0.18) 100%)",
                                      boxShadow: "0 8px 20px -10px rgba(16, 185, 129, 0.4), inset 0 1px 0 rgba(255,255,255,0.45)",
                                    }}
                                  />
                                ) : null}
                                <span
                                  className="relative z-10 font-mono text-[13px] font-bold tabular-nums"
                                  style={{
                                    color: isFull
                                      ? "var(--text-tertiary)"
                                      : isActive
                                        ? emeraldTextHex
                                        : "var(--text-primary)",
                                    textDecoration: isFull
                                      ? "line-through"
                                      : "none",
                                  }}
                                >
                                  {slot.label}
                                </span>
                                <span
                                  className="relative z-10 inline-flex items-center gap-1.5 text-[11px] font-bold"
                                  style={{ color: statusTextColor }}
                                >
                                  <span
                                    className="h-2 w-2 rounded-full"
                                    style={{
                                      backgroundColor: dotColor,
                                      boxShadow: `0 0 8px ${dotColor}99`,
                                    }}
                                    aria-hidden="true"
                                  />
                                  {slot.availability}
                                </span>
                              </motion.button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Minimal Frosted Patient Inputs */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="booking-patient-name"
                    className="text-xs font-semibold"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Patient Name{" "}
                    <span
                      style={{ color: roseHex }}
                      aria-hidden="true"
                    >
                      *
                    </span>
                  </label>
                  <input
                    ref={nameInputRef}
                    id="booking-patient-name"
                    name="patientName"
                    type="text"
                    required
                    maxLength={STORE_LIMITS.patientName}
                    autoComplete="name"
                    value={patientName}
                    onChange={handleNameChange}
                    placeholder="e.g. Rohan Deshmukh"
                    aria-invalid={nameError ? true : undefined}
                    aria-describedby={
                      nameError ? "booking-name-error" : undefined
                    }
                    className="spatial-focus min-h-11 w-full rounded-[14px] px-3.5 text-sm transition-shadow placeholder:opacity-55"
                    style={{
                      backgroundColor: "var(--surface-inset-bg)",
                      borderTop: nameError
                        ? `1px solid ${roseHex}`
                        : "1px solid var(--glass-1-spec)",
                      boxShadow: nameError
                        ? `0 0 0 2px ${roseHex}33`
                        : "var(--surface-inset-shadow)",
                      color: "var(--text-primary)",
                    }}
                  />
                  <AnimatePresence initial={false}>
                    {nameError ? (
                      <motion.p
                        key="name-error"
                        id="booking-name-error"
                        role="alert"
                        initial={reduced ? false : { opacity: 0, y: -4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={reduced ? undefined : { opacity: 0, y: -4 }}
                        transition={
                          reduced ? INSTANT : { duration: 0.16, ease: EASE }
                        }
                        className="flex items-center gap-1.5 text-xs font-medium"
                        style={{ color: roseHex }}
                      >
                        <AlertCircle
                          size={13}
                          strokeWidth={2.2}
                          className="shrink-0"
                          aria-hidden="true"
                        />
                        <span>{nameError}</span>
                      </motion.p>
                    ) : null}
                  </AnimatePresence>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="booking-patient-phone"
                    className="text-xs font-semibold"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Phone Number{" "}
                    <span
                      className="font-normal"
                      style={{ color: "var(--text-tertiary)" }}
                    >
                      (Optional)
                    </span>
                  </label>
                  <input
                    id="booking-patient-phone"
                    name="patientPhone"
                    type="tel"
                    inputMode="tel"
                    maxLength={STORE_LIMITS.patientPhone}
                    autoComplete="tel"
                    value={patientPhone}
                    onChange={(event) => setPatientPhone(event.target.value)}
                    placeholder="+91 98XXX XXXXX"
                    className="spatial-focus min-h-11 w-full rounded-[14px] px-3.5 font-mono text-sm tabular-nums transition-shadow placeholder:font-sans placeholder:opacity-55"
                    style={{
                      backgroundColor: "var(--surface-inset-bg)",
                      borderTop: "1px solid var(--glass-1-spec)",
                      boxShadow: "var(--surface-inset-shadow)",
                      color: "var(--text-primary)",
                    }}
                  />
                </div>
              </div>

              {/* Live Mini Summary Strip */}
              <div
                className="flex flex-col gap-2 rounded-[16px] p-3.5"
                style={{
                  backgroundColor: "var(--surface-inset-bg)",
                  borderTop: "1px solid var(--surface-hairline)",
                  boxShadow: "var(--surface-inset-shadow)",
                }}
                aria-live="polite"
              >
                <div className="flex items-center gap-1.5">
                  <Sparkles
                    size={12}
                    strokeWidth={2.1}
                    style={{ color: "var(--accent-primary)" }}
                    aria-hidden="true"
                  />
                  <span
                    className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em]"
                    style={{ color: "var(--text-tertiary)" }}
                  >
                    Live Slot Summary
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium sm:text-[13px]">
                  <span style={{ color: "var(--text-primary)" }}>
                    {treatment}
                  </span>
                  <span
                    style={{ color: "var(--text-tertiary)" }}
                    aria-hidden="true"
                  >
                    •
                  </span>
                  <span
                    className="font-mono tabular-nums"
                    style={{ color: "var(--accent-primary)" }}
                  >
                    {dateSummaryText}
                  </span>
                  <span
                    style={{ color: "var(--text-tertiary)" }}
                    aria-hidden="true"
                  >
                    •
                  </span>
                  <span
                    className="font-mono tabular-nums"
                    style={{
                      color: hasOpenSlot ? "var(--text-primary)" : roseHex,
                    }}
                  >
                    {hasOpenSlot
                      ? (activeSlot?.label ?? "Available")
                      : "All slots full"}
                  </span>
                  <span
                    style={{ color: "var(--text-tertiary)" }}
                    aria-hidden="true"
                  >
                    •
                  </span>
                  <span
                    className="font-mono tabular-nums"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    {patientCountLabel}
                  </span>
                </div>
              </div>

              {/* MorphActionButton Rich WhatsApp Emerald CTA */}
              <div className="flex flex-col gap-2">
                <MorphActionButton
                  label="Confirm Slot on WhatsApp"
                  successLabel="Slot Ready"
                  icon={MessageCircle}
                  accent={EMERALD_HEX}
                  loadingDuration={850}
                  resetDelay={2500}
                  variant="emerald"
                  onBeforeStart={validateBeforeSubmit}
                  onStateChange={setSubmitState}
                  onComplete={handleBookingComplete}
                  className="w-full"
                />

                <AnimatePresence initial={false}>
                  {submitState === "success" ? (
                    <motion.div
                      key="whatsapp-fallback"
                      initial={reduced ? false : { opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reduced ? undefined : { opacity: 0, y: -4 }}
                      transition={
                        reduced ? INSTANT : { duration: 0.16, ease: EASE }
                      }
                      className="flex flex-col items-center gap-1 text-center text-xs"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      <p
                        className="inline-flex items-center gap-1.5 font-semibold"
                        style={{ color: emeraldTextHex }}
                      >
                        <CheckCircle2
                          size={13}
                          strokeWidth={2.3}
                          aria-hidden="true"
                        />
                        <span>Saved to clinic queue</span>
                      </p>
                      <p>
                        WhatsApp tab did not open?{" "}
                        <a
                          href={submittedHref || liveWhatsappHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="spatial-focus font-semibold underline underline-offset-2"
                          style={{ color: "var(--accent-primary)" }}
                        >
                          Tap to open booking message
                        </a>
                      </p>
                    </motion.div>
                  ) : null}
                </AnimatePresence>

                {/* 1-Tap Save Clinic Contact shown right after a booking submit */}
                {submitState === "success" ? (
                  <motion.div
                    key="save-contact-after-booking"
                    initial={reduced ? false : { opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={reduced ? INSTANT : { duration: 0.16, ease: EASE }}
                    className="flex flex-col gap-1.5"
                  >
                    <span
                      className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em]"
                      style={{ color: "var(--text-tertiary)" }}
                    >
                      Save the clinic number before you go
                    </span>
                    <SaveClinicContactButton className="w-full" />
                  </motion.div>
                ) : null}
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* =====================================================================
       * Part B — Spatial Location Card (#location)
       * =================================================================== */}
      <section
        id="location"
        aria-labelledby="heading-location"
        className="scroll-mt-32 xl:scroll-mt-24"
      >
        <motion.div
          initial={reduced ? false : { opacity: 1, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: "some" }}
          transition={cardTransition}
          className="glass-1 grid grid-cols-1 gap-6 rounded-[20px] p-4 sm:p-6 lg:grid-cols-12 lg:items-center lg:gap-7 xl:p-7"
        >
          {/* Left Column: Address, Timings, Parking & Actions */}
          <div className="flex flex-col gap-5 lg:col-span-5">
            <div className="flex flex-col gap-3">
              <div className="glass-3 inline-flex w-fit max-w-full items-center gap-2 rounded-full px-3 py-1.5">
                <MapPin
                  size={14}
                  strokeWidth={2.1}
                  className="shrink-0"
                  style={{ color: "var(--accent-primary)" }}
                  aria-hidden="true"
                />
                <span
                  className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em] sm:text-[11px]"
                  style={{ color: "var(--text-primary)" }}
                >
                  {STUDIO_LOCATION.eyebrow}
                </span>
              </div>

              <h2
                id="heading-location"
                className="text-[24px] font-semibold leading-[1.15] tracking-[-0.025em] sm:text-[30px]"
                style={{ color: "var(--text-primary)" }}
              >
                Find Us in{" "}
                {(profile.locationShort.split(",")[0] ?? "").trim() ||
                  profile.locationShort}
              </h2>
            </div>

            <div className="flex flex-col gap-3.5">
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
                <div>
                  <p
                    className="font-mono text-[10px] font-bold uppercase tracking-[0.12em]"
                    style={{ color: "var(--text-tertiary)" }}
                  >
                    Clinic Address
                  </p>
                  <p
                    className="mt-0.5 text-sm font-medium leading-relaxed"
                    style={{ color: "var(--text-primary)" }}
                  >
                    {profile.address}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <span
                  className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl"
                  style={{
                    backgroundColor: "var(--cat-rest-bg)",
                    color: "var(--cat-rest-text)",
                  }}
                  aria-hidden="true"
                >
                  <Clock size={17} strokeWidth={2.1} />
                </span>
                <div>
                  <p
                    className="font-mono text-[10px] font-bold uppercase tracking-[0.12em]"
                    style={{ color: "var(--text-tertiary)" }}
                  >
                    Clinic Hours
                  </p>
                  <p
                    className="mt-0.5 text-sm font-medium leading-relaxed"
                    style={{ color: "var(--text-primary)" }}
                  >
                    {profile.timings}
                  </p>
                  <p
                    className="text-xs"
                    style={{ color: "var(--text-tertiary)" }}
                  >
                    {profile.sundayNote}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <span
                  className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl"
                  style={{
                    backgroundColor: "var(--cat-imp-bg)",
                    color: "var(--cat-imp-text)",
                  }}
                  aria-hidden="true"
                >
                  <Car size={17} strokeWidth={2.1} />
                </span>
                <div>
                  <p
                    className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em]"
                    style={{ color: "var(--text-tertiary)" }}
                  >
                    Dedicated Parking
                  </p>
                  <p
                    className="mt-0.5 text-xs leading-relaxed sm:text-[13px]"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    {STUDIO_LOCATION.parkingNote}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2.5 pt-1 sm:flex-row sm:flex-wrap sm:items-center">
              <motion.a
                href={profile.googleMapsUrl || STUDIO_LOCATION.mapsHref}
                target="_blank"
                rel="noopener noreferrer"
                whileTap={reduced ? undefined : { scale: 0.97 }}
                transition={SPRING.pop}
                className="cta-primary spatial-focus inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold sm:w-auto"
              >
                <ExternalLink size={16} strokeWidth={2} aria-hidden="true" />
                <span>Open in Google Maps</span>
              </motion.a>

              <motion.a
                href={phoneHref}
                whileTap={reduced ? undefined : { scale: 0.97 }}
                transition={SPRING.pop}
                className="glass-3 spatial-focus inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full px-5 font-mono text-xs font-semibold tabular-nums sm:w-auto sm:text-[13px]"
                style={{ color: "var(--text-primary)" }}
              >
                <Phone
                  size={15}
                  strokeWidth={2}
                  style={{ color: "var(--accent-emerald)" }}
                  aria-hidden="true"
                />
                <span>{profile.phoneDisplay}</span>
              </motion.a>

              <SaveClinicContactButton className="w-full sm:w-auto" />
            </div>
          </div>

          {/* Right Column: Minimal Inline SVG Street-Grid Map */}
          <div className="lg:col-span-7">
            <DharampethStreetMap
              accentHex={accentHex}
              clinicName={profile.clinicName}
              locationShort={profile.locationShort}
              address={profile.address}
              mapsHref={profile.googleMapsUrl || STUDIO_LOCATION.mapsHref}
              isLight={isLight}
              reduced={reduced}
            />
          </div>
        </motion.div>
      </section>

      {/* Sleek Non-Overlapping Bottom Footer Strip with SEO Links & Attribution */}
      <footer
        aria-label="Clinic footer and studio attribution"
        className="glass-1 flex flex-col gap-4 rounded-[20px] px-4 py-4 sm:px-6 sm:py-5"
      >
        {/* Multi-column SEO Navigation Links (public routes only; /review stays unlisted) */}
        <div
          className="grid grid-cols-1 gap-5 pb-4 sm:grid-cols-2 md:grid-cols-3"
          style={{ borderBottom: "1px solid var(--surface-hairline)" }}
        >
          <div className="flex flex-col gap-1.5">
            <p
              className="font-mono text-[10px] font-bold uppercase tracking-[0.14em]"
              style={{ color: "var(--text-tertiary)" }}
            >
              Treatments
            </p>
            <ul className="grid grid-cols-1 gap-0.5">
              {TREATMENTS_SEO.map((item) => (
                <li key={item.slug}>
                  <Link
                    href={`/treatments/${item.slug}`}
                    className="spatial-focus inline-flex min-h-11 items-center rounded-lg px-1 text-xs font-medium transition-colors hover:text-[var(--accent-primary)] sm:text-[13px]"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    {item.shortTitle}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-col gap-1.5">
            <p
              className="font-mono text-[10px] font-bold uppercase tracking-[0.14em]"
              style={{ color: "var(--text-tertiary)" }}
            >
              Clinic &amp; Care
            </p>
            <ul className="grid grid-cols-1 gap-0.5">
              <li>
                <Link
                  href="/about"
                  className="spatial-focus inline-flex min-h-11 items-center rounded-lg px-1 text-xs font-medium transition-colors hover:text-[var(--accent-primary)] sm:text-[13px]"
                  style={{ color: "var(--text-secondary)" }}
                >
                  About Doctor &amp; Sterilization
                </Link>
              </li>
              <li>
                <Link
                  href="/care"
                  className="spatial-focus inline-flex min-h-11 items-center rounded-lg px-1 text-xs font-medium transition-colors hover:text-[var(--accent-primary)] sm:text-[13px]"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Post-Op Care Guides (EN / MR / HI)
                </Link>
              </li>
            </ul>
          </div>

          <div className="flex flex-col gap-1.5 sm:col-span-2 md:col-span-1">
            <p
              className="font-mono text-[10px] font-bold uppercase tracking-[0.14em]"
              style={{ color: "var(--text-tertiary)" }}
            >
              Lead Clinician
            </p>
            <p
              className="pt-1 text-xs font-semibold sm:text-[13px]"
              style={{ color: "var(--text-primary)" }}
            >
              {profile.doctorName}
            </p>
            <p
              className="text-xs leading-relaxed"
              style={{ color: "var(--text-secondary)" }}
            >
              {profile.doctorQualification}
            </p>
            <p
              className="font-mono text-[11px]"
              style={{ color: "var(--text-tertiary)" }}
            >
              {profile.timings}
            </p>
          </div>
        </div>

        {/* Bottom Identity, Admin & Studio Attribution Bar */}
        <div className="flex flex-col items-center justify-between gap-3 text-center sm:flex-row sm:flex-wrap sm:text-left">
          <div className="flex flex-col gap-0.5 sm:flex-row sm:items-center sm:gap-3">
            <span
              className="text-xs font-bold tracking-[-0.01em]"
              style={{ color: "var(--text-primary)" }}
            >
              {profile.clinicFullName}
            </span>
            <span
              className="hidden text-xs sm:inline"
              style={{ color: "var(--text-tertiary)" }}
              aria-hidden="true"
            >
              &bull;
            </span>
            <span
              className="font-mono text-[11px] font-medium"
              style={{ color: "var(--text-secondary)" }}
            >
              {profile.locationShort} &bull; Reg. {profile.registrationNumber}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2">
            <Link
              href="/care"
              className="spatial-focus inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full px-3.5 py-2 text-[11px] font-semibold transition-colors hover:bg-[var(--surface-hover)]"
              style={{
                backgroundColor: "var(--surface-inset-bg)",
                borderTop: "1px solid var(--surface-hairline)",
                color: "var(--text-secondary)",
              }}
            >
              <HeartPulse size={12} strokeWidth={2.2} aria-hidden="true" />
              <span>Post-Op Care</span>
            </Link>

            <Link
              href="/admin"
              className="spatial-focus inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full px-3.5 py-2 text-[11px] font-semibold transition-colors hover:bg-[var(--surface-hover)]"
              style={{
                backgroundColor: "var(--surface-inset-bg)",
                borderTop: "1px solid var(--surface-hairline)",
                color: "var(--text-secondary)",
              }}
            >
              <Lock size={12} strokeWidth={2.2} aria-hidden="true" />
              <span>Clinic Admin</span>
            </Link>

            <motion.a
              href={STUDIO_ATTRIBUTION.href}
              target="_blank"
              rel="noopener noreferrer"
              whileTap={reduced ? undefined : { scale: 0.97 }}
              transition={SPRING.pop}
              className="spatial-focus inline-flex min-h-11 max-w-full items-center justify-center gap-1.5 rounded-full px-4 py-2 text-[11px] font-semibold transition-all hover:scale-[1.02]"
              style={{
                background: isLight
                  ? "linear-gradient(135deg, rgba(224,242,254,0.9) 0%, rgba(224,231,255,0.9) 100%)"
                  : "linear-gradient(135deg, rgba(14,165,233,0.18) 0%, rgba(79,70,229,0.2) 100%)",
                color: "var(--text-primary)",
                boxShadow: "0 6px 18px -8px rgba(14, 165, 233, 0.34), inset 0 1px 0 rgba(255,255,255,0.5)",
              }}
              aria-label={STUDIO_ATTRIBUTION.label}
            >
              <Sparkles
                size={12}
                strokeWidth={2.2}
                className="shrink-0"
                style={{ color: "var(--accent-primary)" }}
                aria-hidden="true"
              />
              <span className="truncate">{STUDIO_ATTRIBUTION.label}</span>
            </motion.a>
          </div>
        </div>
      </footer>
    </div>
  );
}
