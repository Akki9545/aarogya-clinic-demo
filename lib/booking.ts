/**
 * Shared scheduling, location, and WhatsApp booking constants for Step 6
 * BookingLocationDock (#book and #location) at Aarogya Dental & Implant Studio.
 */

import {
  buildSafeWhatsAppHref,
  normalizeWhatsAppDigits,
  sanitizeStoredText,
} from "@/lib/security";

/** Treatment selector options available inside the WhatsApp appointment dock. */
export const BOOKING_TREATMENTS = [
  "Consultation",
  "Painless Root Canal",
  "Dental Implant",
  "Aligners",
  "Scaling & Polish",
  "3D CBCT Scan",
] as const;

/** Union of valid selectable booking treatment names. */
export type BookingTreatment = (typeof BOOKING_TREATMENTS)[number];

/** Period bucket for clinic appointment slots. */
export type SlotPeriod = "Morning" | "Evening";

/** Definition of one selectable appointment time slot chip. */
export interface BookingTimeSlot {
  /** Stable identifier for the slot chip. */
  id: string;
  /** Time label shown to the patient and embedded in WhatsApp message. */
  label: string;
  /** Morning or Evening grouping. */
  period: SlotPeriod;
  /** Concise availability descriptor rendered beside the emerald indicator. */
  availability: string;
  /** True when only limited slots remain (shifts indicator to subtle coral). */
  limited?: boolean;
}

/** Date option synchronized between the 5 quick day pills and CalendarTile. */
export interface BookingDateOption {
  /** Stable ISO-style local calendar key (YYYY-MM-DD). */
  key: string;
  /** Short pill label ("Today", "Tomorrow", or "Wed 30"). */
  pillLabel: string;
  /** Short 3-letter uppercase month passed to CalendarTile. */
  monthShort: string;
  /** Two-digit or numeric day of month passed to CalendarTile. */
  dayNumber: string;
  /** Full readable date string used in the summary strip and WhatsApp message. */
  summaryLabel: string;
}

/** Minimum and maximum patients allowed per booking request. */
export const PATIENT_COUNT_MIN = 1;
export const PATIENT_COUNT_MAX = 4;

/** Clinic WhatsApp number without leading plus sign for wa.me links. */
export const BOOKING_WHATSAPP_NUMBER = "919545254085";

/** Clinic appointment time slots grouped into Morning and Evening windows. */
export const BOOKING_TIME_SLOTS: readonly BookingTimeSlot[] = [
  {
    id: "m-1030",
    label: "10:30 AM",
    period: "Morning",
    availability: "Available",
  },
  {
    id: "m-1200",
    label: "12:00 PM",
    period: "Morning",
    availability: "2 left",
    limited: true,
  },
  {
    id: "e-1730",
    label: "5:30 PM",
    period: "Evening",
    availability: "Available",
  },
  {
    id: "e-1900",
    label: "7:00 PM",
    period: "Evening",
    availability: "1 left",
    limited: true,
  },
] as const;

/** Static placeholder pill labels rendered safely during SSR before mount. */
export const SSR_DATE_PILL_LABELS = [
  "Today",
  "Tomorrow",
  "Day 3",
  "Day 4",
  "Day 5",
] as const;

/** Clinic address, timings, parking guidance, and external contact links. */
export const STUDIO_LOCATION = {
  eyebrow: "VISIT THE STUDIO",
  heading: "Find Us in Dharampeth",
  address: "Plot 14, Near Shankar Nagar Square, Dharampeth, Nagpur – 440010",
  timings: "Mon–Sat: 10:00 AM – 2:00 PM, 5:00 PM – 8:30 PM",
  sundayNote: "Sunday: Emergency & Pre-Booked Implants Only",
  parkingNote:
    "Dedicated on-site car and two-wheeler parking right beside the Plot 14 ground-floor entrance.",
  mapsHref:
    "https://www.google.com/maps/search/?api=1&query=Plot+14+Shankar+Nagar+Square+Dharampeth+Nagpur+440010",
  phoneDisplay: "+91 95452 54085",
  phoneHref: "tel:+919545254085",
  coordinates: "21.1394 N, 79.0558 E",
} as const;

/** Studio attribution floating badge content and destination. */
export const STUDIO_ATTRIBUTION = {
  label: "Built by Software Pro • Get This For Your Clinic",
  href: "https://www.softwarepro.online/estimator",
} as const;

const MONTHS_SHORT = [
  "JAN",
  "FEB",
  "MAR",
  "APR",
  "MAY",
  "JUN",
  "JUL",
  "AUG",
  "SEP",
  "OCT",
  "NOV",
  "DEC",
] as const;

const DAYS_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

/**
 * Returns the browser's current local calendar date formatted as YYYY-MM-DD.
 * Safe to invoke inside `useSyncExternalStore` client snapshots only.
 */
export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Builds 5 consecutive selectable date options starting from a local YYYY-MM-DD
 * calendar key, labeling the first two as Today and Tomorrow.
 */
export function buildUpcomingDates(dateKey: string): BookingDateOption[] {
  const [yStr, mStr, dStr] = dateKey.split("-");
  const baseYear = Number(yStr);
  const baseMonth = Number(mStr) - 1;
  const baseDay = Number(dStr);

  if (
    !Number.isFinite(baseYear) ||
    !Number.isFinite(baseMonth) ||
    !Number.isFinite(baseDay)
  ) {
    return [];
  }

  return Array.from({ length: 5 }, (_, offset) => {
    const dt = new Date(baseYear, baseMonth, baseDay + offset);
    const monthShort = MONTHS_SHORT[dt.getMonth()];
    const monthTitle =
      monthShort.charAt(0) + monthShort.slice(1).toLowerCase();
    const dayNum = dt.getDate();
    const dayNumber = String(dayNum).padStart(2, "0");
    const weekday = DAYS_SHORT[dt.getDay()];

    const pillLabel =
      offset === 0
        ? "Today"
        : offset === 1
          ? "Tomorrow"
          : `${weekday} ${dayNum}`;

    const summaryLabel =
      offset === 0
        ? `Today, ${dayNum} ${monthTitle}`
        : offset === 1
          ? `Tomorrow, ${dayNum} ${monthTitle}`
          : `${weekday}, ${dayNum} ${monthTitle}`;

    return {
      key: getLocalDateKey(dt),
      pillLabel,
      monthShort,
      dayNumber,
      summaryLabel,
    };
  });
}

/** Input fields used to construct the formatted WhatsApp appointment URL. */
export interface BookingWhatsAppParams {
  /** Verified non-empty patient full name. */
  patientName: string;
  /** Optional patient contact number entered in the form. */
  patientPhone: string;
  /** Selected dental treatment or scan label. */
  treatment: BookingTreatment;
  /** Human-readable date string (e.g., "Today, 28 Dec"). */
  dateLabel: string;
  /** Selected appointment slot label (e.g., "10:30 AM"). */
  slotLabel: string;
  /** Number of patients/family members (1 to 4). */
  patientCount: number;
  /** Optional dynamic WhatsApp target digits from the clinic store. */
  whatsappNumber?: string;
  /** Optional dynamic studio full name from the clinic store. */
  clinicName?: string;
}

/**
 * Generates a formatted `https://wa.me/...` booking URL containing patient
 * name, treatment, date, slot, patient count, and optional phone.
 */
export function buildBookingWhatsAppHref({
  patientName,
  patientPhone,
  treatment,
  dateLabel,
  slotLabel,
  patientCount,
  whatsappNumber = BOOKING_WHATSAPP_NUMBER,
  clinicName = "Aarogya Dental & Implant Studio",
}: BookingWhatsAppParams): string {
  const cleanClinic =
    sanitizeStoredText(clinicName, 100) || "Aarogya Dental & Implant Studio";
  const cleanName = sanitizeStoredText(patientName, 100);
  const cleanPhone = sanitizeStoredText(patientPhone, 24);
  const cleanDate = sanitizeStoredText(dateLabel, 40);
  const cleanSlot = sanitizeStoredText(slotLabel, 24);
  const safeCount = Number.isFinite(patientCount)
    ? Math.max(PATIENT_COUNT_MIN, Math.min(PATIENT_COUNT_MAX, Math.round(patientCount)))
    : PATIENT_COUNT_MIN;
  const patientText =
    safeCount === 1 ? "1 Patient" : `${safeCount} Patients`;

  const lines = [
    `Hello ${cleanClinic},`,
    "",
    "I would like to confirm an appointment slot:",
    `- Patient Name: ${cleanName}`,
    ...(cleanPhone ? [`- Phone: ${cleanPhone}`] : []),
    `- Treatment: ${treatment}`,
    `- Preferred Date: ${cleanDate}`,
    `- Time Slot: ${cleanSlot}`,
    `- Patients: ${patientText}`,
    "",
    "Please share slot confirmation. Thank you.",
  ];

  return buildSafeWhatsAppHref(
    whatsappNumber,
    BOOKING_WHATSAPP_NUMBER,
    lines.join("\n"),
  );
}

/** Parameters for constructing a clinic-to-patient WhatsApp reply URL. */
export interface PatientReplyWhatsAppParams {
  /** Patient phone number (10-digit Indian numbers are prefixed with 91). */
  patientPhone: string;
  /** Patient name addressed in the reply. */
  patientName: string;
  /** Requested treatment or procedure name. */
  treatment: string;
  /** Human-readable date string. */
  dateLabel: string;
  /** Human-readable slot time label. */
  slotLabel: string;
  /** Current appointment workflow status. */
  status: string;
  /** Clinic full display name. */
  clinicName: string;
  /** Clinic contact number displayed in signature. */
  clinicPhone?: string;
}

/**
 * Generates a pre-filled WhatsApp confirmation/follow-up message directed
 * to the patient's phone number from the `/admin` appointments manager.
 */
export function buildPatientReplyWhatsAppHref({
  patientPhone,
  patientName,
  treatment,
  dateLabel,
  slotLabel,
  status,
  clinicName,
  clinicPhone,
}: PatientReplyWhatsAppParams): string | null {
  const target = normalizeWhatsAppDigits(patientPhone);
  if (!target) return null;

  const cleanName = sanitizeStoredText(patientName, 100);
  const cleanTreatment = sanitizeStoredText(treatment, 100);
  const cleanDate = sanitizeStoredText(dateLabel, 40);
  const cleanSlot = sanitizeStoredText(slotLabel, 24);
  const cleanClinic = sanitizeStoredText(clinicName, 100);
  const cleanClinicPhone = clinicPhone ? sanitizeStoredText(clinicPhone, 24) : "";

  const statusLine =
    status === "Confirmed"
      ? "Your appointment slot is confirmed."
      : status === "Completed"
        ? "Thank you for visiting us today. Please reach out if you have any post-visit questions."
        : status === "Cancelled"
          ? "Your appointment slot has been cancelled. Reply anytime if you would like to reschedule."
          : "We have received your appointment request and are ready to confirm your slot.";

  const lines = [
    `Hello ${cleanName},`,
    "",
    `Greetings from ${cleanClinic}.`,
    statusLine,
    "",
    `- Treatment: ${cleanTreatment}`,
    `- Date: ${cleanDate}`,
    `- Time Slot: ${cleanSlot}`,
    ...(cleanClinicPhone ? ["", `For assistance, call ${cleanClinicPhone}.`] : []),
  ];

  return buildSafeWhatsAppHref(target, target, lines.join("\n"));
}
