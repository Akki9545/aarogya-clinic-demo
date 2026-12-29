/**
 * Shared client clinic state schema, defaults, validation, and persistence
 * helpers for Aarogya Dental & Implant Studio.
 *
 * Designed with clean TypeScript interfaces and a pluggable
 * `ClinicStoreAdapter` so Firebase Firestore or Supabase Realtime can replace
 * the default `localStorage` adapter without changing UI components.
 */

import {
  BOOKING_TIME_SLOTS,
  BOOKING_WHATSAPP_NUMBER,
  STUDIO_LOCATION,
  type SlotPeriod,
} from "@/lib/booking";
import { CLINIC_INFO } from "@/lib/clinic";
import {
  COMPLIANCE_META,
  RATE_CARD_PRICE_MODES,
  RATE_PROCEDURES,
  type RateCategory,
  type RateCardPriceMode,
  type RateLanguage,
} from "@/lib/rates";
import { DOCTOR_CREDENTIALS } from "@/lib/treatments";
import {
  isValidCareTemplate,
  isValidIndianPhone10,
} from "@/lib/postOpGuides";
import {
  buildSafeTelHref,
  isDangerousKey,
  isSafeHttpUrl,
  normalizeWhatsAppDigits,
  sanitizeInlineText,
  sanitizeMessageText,
  sanitizePhoneDigits,
  sanitizeStoredText,
} from "@/lib/security";
import {
  DEMO_SMILE_IMAGES,
  MAX_SMILE_CASES,
  isTrustedDemoSmileImage,
} from "@/lib/smileGallery";
import {
  MAX_IMAGE_DATA_URL_LENGTH,
  isSafeHttpsImageUrl,
  isSafeRasterDataUrl,
} from "@/lib/imageCompress";

export { normalizeWhatsAppDigits, sanitizePhoneDigits };

/** Current persisted store schema version for safe migrations. */
export const CLINIC_STORE_VERSION = 1;

/** localStorage key shared across tabs for instant live sync. */
export const CLINIC_STORE_STORAGE_KEY = "aarogya-clinic-store-v1";

/** Centralized runtime validation and input length limits shared by store and forms. */
export const STORE_LIMITS = {
  maxStoreJsonBytes: 4_500_000,
  maxSlots: 24,
  maxProcedures: 100,
  maxAppointments: 500,
  maxSmileCases: MAX_SMILE_CASES,
  maxFee: 10_000_000,
  maxWaitingPatients: 99,
  maxWaitMinutes: 240,
  maxPatientCount: 10,
  id: 64,
  slotId: 40,
  slotLabel: 24,
  code: 10,
  clinicName: 60,
  clinicFullName: 100,
  locationShort: 80,
  address: 200,
  doctorName: 80,
  doctorQualification: 100,
  doctorExperience: 60,
  registrationNumber: 40,
  phoneDisplay: 24,
  whatsappNumber: 15,
  timings: 120,
  sundayNote: 120,
  noticeBanner: 200,
  statusLabel: 60,
  procedureTitle: 120,
  procedureNote: 240,
  patientName: 100,
  patientPhone: 24,
  treatment: 100,
  dateLabel: 40,
  notes: 300,
  createdAt: 40,
  mapsUrl: 400,
  reviewUrl: 500,
  feedbackMessage: 600,
  maxPrivateFeedbacks: 100,
  quickSendLog: 600,
  maxQuickSendLog: 10,
  smileTitle: 80,
  smileCategory: 60,
  smileDuration: 40,
  smileNote: 240,
  smileImageUrl: MAX_IMAGE_DATA_URL_LENGTH,
} as const;

/** Discrete slot availability options managed from /admin. */
export type SlotAvailability = "Available" | "2 left" | "1 left" | "Full";

/** Ordered slot availability options for segmented controls. */
export const SLOT_AVAILABILITY_OPTIONS: readonly SlotAvailability[] = [
  "Available",
  "2 left",
  "1 left",
  "Full",
] as const;

/** Preset live queue status labels shown in the admin console. */
export const QUEUE_STATUS_PRESETS = [
  "Open — Accepting Walk-Ins",
  "Doctor in Procedure",
  "Break Time",
  "Emergency Only",
  "Closed for Today",
] as const;

/** Live waiting-room queue state reflected in the site header and hero. */
export interface LiveQueueState {
  /** Number of patients currently waiting in clinic (0–99). */
  waitingPatients: number;
  /** Estimated wait duration in minutes (0–240). */
  estWaitMinutes: number;
  /** Operational status text displayed to visitors. */
  statusLabel: string;
}

/** DCI ethics & privacy visibility toggles for the public site. */
export interface ClinicComplianceSettings {
  /** Show statistical marketing counters and comfort meters on `/`. */
  showTrustMetrics: boolean;
  /** Opt-in percentage savings badge on the EMI preventive bundle add-on. */
  showBundleSavingsBadge: boolean;
  /** Rate card fee display mode: exact numeric, indicative band, or localized "On Consultation". */
  rateCardPriceMode: RateCardPriceMode;
}

/** Explicit 3-way OPD schedule override modes controlled from /admin. */
export const OPD_OVERRIDE_MODES = [
  "auto",
  "force_open",
  "force_closed",
] as const;

/** Union of valid OPD schedule override modes. */
export type OpdOverrideMode = (typeof OPD_OVERRIDE_MODES)[number];

/** IST OPD auto-schedule settings powering the Smart Live Queue fallback. */
export interface QueueScheduleSettings {
  /** Explicit 3-way status override: follow IST schedule, force live queue, or force closed. */
  overrideMode: OpdOverrideMode;
  /** Legacy flag kept synced with `overrideMode === "auto"` for snapshot compatibility. */
  autoOpdSchedule: boolean;
  /** Morning OPD start time, 24h "HH:MM". */
  morningStart: string;
  /** Morning OPD end time, 24h "HH:MM". */
  morningEnd: string;
  /** Evening OPD start time, 24h "HH:MM". */
  eveningStart: string;
  /** Evening OPD end time, 24h "HH:MM". */
  eveningEnd: string;
  /** Weekdays the clinic is fully closed (0=Sun … 6=Sat). */
  closedDays: number[];
}

/** One-tap queue preset identifiers for the admin overview tab. */
export type QueuePresetId = "free" | "normal" | "busy";

/** One-tap live queue presets applied instantly from /admin. */
export const QUEUE_PRESETS: Record<
  QueuePresetId,
  { label: string; patch: LiveQueueState }
> = {
  free: {
    label: "Free",
    patch: {
      waitingPatients: 0,
      estWaitMinutes: 0,
      statusLabel: "Open — Immediate Seating",
    },
  },
  normal: {
    label: "Normal",
    patch: {
      waitingPatients: 2,
      estWaitMinutes: 10,
      statusLabel: "Open — Accepting Walk-Ins",
    },
  },
  busy: {
    label: "Busy",
    patch: {
      waitingPatients: 5,
      estWaitMinutes: 25,
      statusLabel: "High Walk-In Volume",
    },
  },
};

/** Ordered one-tap queue preset identifiers. */
export const QUEUE_PRESET_IDS = Object.keys(QUEUE_PRESETS) as QueuePresetId[];

/** Default DCI compliance visibility settings. */
export const DEFAULT_COMPLIANCE_SETTINGS: ClinicComplianceSettings = {
  showTrustMetrics: true,
  showBundleSavingsBadge: false,
  rateCardPriceMode: "exact",
};

/** Default IST OPD auto-schedule settings. */
export const DEFAULT_QUEUE_SCHEDULE: QueueScheduleSettings = {
  overrideMode: "auto",
  autoOpdSchedule: true,
  morningStart: "10:00",
  morningEnd: "14:00",
  eveningStart: "17:00",
  eveningEnd: "21:00",
  closedDays: [0],
};

/** Semantic tone derived from a queue status label. */
export type QueueTone = "open" | "busy" | "closed";

/** Editable clinic identity, contact, credential, and announcement details. */
export interface ClinicProfile {
  /** Short studio title displayed in the top bar. */
  clinicName: string;
  /** Full studio title displayed in footer, WhatsApp, and standee. */
  clinicFullName: string;
  /** Concise neighborhood and city subtitle. */
  locationShort: string;
  /** Full street address displayed in location card and standee. */
  address: string;
  /** Lead clinician display name (e.g. "Dr. Rohan Deshmukh"). */
  doctorName: string;
  /** Lead clinician qualification line. */
  doctorQualification: string;
  /** Experience summary appended next to the registration badge. */
  doctorExperience: string;
  /** Maharashtra State Dental Council registration code. */
  registrationNumber: string;
  /** Formatted phone string shown in UI links and standee. */
  phoneDisplay: string;
  /** Digits-only WhatsApp number used to construct wa.me links. */
  whatsappNumber: string;
  /** Primary Monday–Saturday operating hours copy. */
  timings: string;
  /** Secondary Sunday/emergency schedule note. */
  sundayNote: string;
  /** Optional announcement text shown as a banner on the main site. */
  noticeBanner: string;
  /** Google Maps directions link (empty until the clinic configures one). */
  googleMapsUrl: string;
  /** Google Business Profile "write a review" link powering the Review Shield. */
  googleReviewUrl: string;
}

/** Star rating buckets collected by the Smart Google Review Shield. */
export type FeedbackRating = 1 | 2 | 3;

/** Private feedback entry routed to the /admin inbox instead of Google. */
export interface PrivateFeedback {
  /** Stable unique identifier. */
  id: string;
  /** Patient name as typed on the /review shield form. */
  patientName: string;
  /** Optional patient phone number (digits kept, may be empty). */
  phone: string;
  /** Star rating that triggered the private route (1, 2, or 3). */
  rating: FeedbackRating;
  /** Sanitized feedback message (HTML/XSS-stripped, max 600 chars). */
  message: string;
  /** ISO timestamp of submission. */
  createdAt: string;
  /** Inbox workflow status. */
  status: "unread" | "resolved";
}

/** Input payload for creating a new private feedback entry from /review. */
export interface NewPrivateFeedbackInput {
  patientName: string;
  phone: string;
  rating: FeedbackRating;
  message: string;
}

/** Configurable appointment window stored in the shared clinic store. */
export interface ClinicTimeSlot {
  /** Stable slot identifier. */
  id: string;
  /** Display time label (e.g. "10:30 AM"). */
  label: string;
  /** Morning or Evening grouping. */
  period: SlotPeriod;
  /** Current live availability state. */
  availability: SlotAvailability;
}

/** Editable tri-lingual rate card procedure row. */
export interface ClinicProcedure {
  /** Stable unique identifier used for keys and edits. */
  id: string;
  /** Short numeric code displayed in tabular mono pills. */
  code: string;
  /** Procedure category for filters. */
  category: Exclude<RateCategory, "all">;
  /** Starting fee in Indian Rupees (integer). */
  startingFee: number;
  /** Localized titles in English, Marathi, and Hindi. */
  title: Record<RateLanguage, string>;
  /** Localized clinical notes describing what the fee covers. */
  note: Record<RateLanguage, string>;
  /** Controls visibility on the public rate card and QR standee. */
  visible: boolean;
}

/** Lifecycle status for an appointment record. */
export type AppointmentStatus =
  | "Pending"
  | "Confirmed"
  | "Completed"
  | "Cancelled";

/** Ordered appointment status values for filters and 1-click updates. */
export const APPOINTMENT_STATUSES: readonly AppointmentStatus[] = [
  "Pending",
  "Confirmed",
  "Completed",
  "Cancelled",
] as const;

/** Origin channel of an appointment entry. */
export type AppointmentSource = "website" | "walk-in";

/** Single appointment entry stored in the clinic queue. */
export interface AppointmentRecord {
  /** Stable unique appointment identifier. */
  id: string;
  /** Full name of the patient. */
  patientName: string;
  /** Contact phone number (may be empty for quick website bookings). */
  patientPhone: string;
  /** Requested treatment or procedure label. */
  treatment: string;
  /** Human-readable date label (e.g. "Today, 28 Dec"). */
  dateLabel: string;
  /** Matching time slot id when assigned to a configured window. */
  slotId: string;
  /** Human-readable slot time label (e.g. "10:30 AM"). */
  slotLabel: string;
  /** Number of patients/family members included in the slot (1–4). */
  patientCount: number;
  /** Estimated treatment fee in INR used in revenue KPIs. */
  estimatedFee: number;
  /** Current workflow status. */
  status: AppointmentStatus;
  /** Channel where this appointment originated. */
  source: AppointmentSource;
  /** Optional clinical or reception note. */
  notes?: string;
  /** ISO timestamp capturing when the record was created. */
  createdAt: string;
}

/** Single Before/After Smile Gallery clinical case managed from /admin. */
export interface SmileCase {
  /** Stable unique identifier. */
  id: string;
  /** Short clinical case headline (e.g. "Single Molar Titanium Implant"). */
  title: string;
  /** Treatment category label (e.g. "Dental Implants"). */
  treatmentCategory: string;
  /** Concise duration label (e.g. "2 Visits", "6 Months"). */
  durationLabel: string;
  /** Sanitized plain-text clinical note describing the outcome. */
  clinicalNote: string;
  /** Safe https:// URL, compressed raster data:image/ URL, or trusted demo SVG. */
  beforeImage: string;
  /** Safe https:// URL, compressed raster data:image/ URL, or trusted demo SVG. */
  afterImage: string;
  /** True for seeded schematic demo visuals; false for real clinic uploads. */
  isDemoCase: boolean;
}

/** Input payload for adding a new Smile Gallery case from /admin. */
export interface NewSmileCaseInput {
  title: string;
  treatmentCategory: string;
  durationLabel: string;
  clinicalNote: string;
  beforeImage: string;
  afterImage: string;
  isDemoCase?: boolean;
}

/** Non-crashing persistence outcome returned by storage adapters. */
export type ClinicStoreSaveResult =
  | { ok: true }
  | {
      ok: false;
      reason: "quota" | "too_large" | "unavailable";
      message: string;
    };

/** Root serializable clinic store snapshot. */
export interface ClinicStoreState {
  /** Schema version number for future migrations. */
  schemaVersion: number;
  /** ISO timestamp of the latest store update. */
  updatedAt: string;
  /** Live waiting room count, wait time, and status banner. */
  liveQueue: LiveQueueState;
  /** DCI ethics & privacy visibility controls (trust metrics, bundle badge, price mode). */
  compliance: ClinicComplianceSettings;
  /** IST OPD auto-schedule powering the Smart Live Queue fallback. */
  queueSchedule: QueueScheduleSettings;
  /** Editable clinic profile and contact settings. */
  profile: ClinicProfile;
  /** Live availability across appointment time windows. */
  slots: ClinicTimeSlot[];
  /** Editable tri-lingual rate card procedures. */
  procedures: ClinicProcedure[];
  /** Active appointments queue (seeded + live bookings + walk-ins). */
  appointments: AppointmentRecord[];
  /** Private 1–3 star Review Shield feedback inbox entries. */
  privateFeedbacks: PrivateFeedback[];
  /** Last 10 zero-API WhatsApp quick-send actions logged by the admin. */
  quickSendLog: QuickSendLogEntry[];
  /** Visibility toggle for the Before/After Smile Gallery on `/`. */
  smileGalleryEnabled: boolean;
  /** Up to 6 Before/After Smile Gallery cases displayed on `/`. */
  smileCases: SmileCase[];
}

/** Zero-API WhatsApp quick-send log entry recorded by the admin console. */
export interface QuickSendLogEntry {
  /** Stable unique log identifier. */
  id: string;
  /** Patient full name addressed in the outbound message. */
  patientName: string;
  /** Sanitized 10-digit Indian mobile the message was sent to. */
  phone10: string;
  /** Template key that produced the outbound message. */
  template: string;
  /** ISO timestamp of the quick-send action. */
  createdAt: string;
}

/** Input payload for adding a new appointment from #book or /admin. */
export interface NewAppointmentInput {
  patientName: string;
  patientPhone: string;
  treatment: string;
  dateLabel: string;
  slotId: string;
  slotLabel: string;
  patientCount: number;
  estimatedFee?: number;
  status?: AppointmentStatus;
  source: AppointmentSource;
  notes?: string;
}

/** Input payload for creating a new tri-lingual rate card procedure. */
export interface NewProcedureInput {
  code?: string;
  category: Exclude<RateCategory, "all">;
  startingFee: number;
  title: Record<RateLanguage, string>;
  note?: Record<RateLanguage, string>;
  visible?: boolean;
}

/**
 * Backend-agnostic storage contract. Swap `createLocalStorageAdapter()` with
 * a Firebase Firestore or Supabase adapter implementing this interface.
 */
export interface ClinicStoreAdapter {
  load: () => ClinicStoreState | null;
  save: (state: ClinicStoreState) => ClinicStoreSaveResult | void;
  subscribe?: (onChange: (state: ClinicStoreState) => void) => () => void;
}

const VALID_AVAILABILITY = new Set<SlotAvailability>(SLOT_AVAILABILITY_OPTIONS);
const VALID_STATUSES = new Set<AppointmentStatus>(APPOINTMENT_STATUSES);
const VALID_CATEGORIES = new Set<Exclude<RateCategory, "all">>([
  "diagnostics",
  "restorative",
  "implants",
]);
const VALID_OPD_OVERRIDE_MODES = new Set<OpdOverrideMode>(OPD_OVERRIDE_MODES);

/** Default Google Maps directions link for the Aarogya Dharampeth studio. */
const DEFAULT_GOOGLE_MAPS_URL =
  "https://www.google.com/maps/search/?api=1&query=Plot+14+Shankar+Nagar+Square+Dharampeth+Nagpur+440010";

/** Deterministic seed timestamp so SSR and client snapshots match identically. */
const SEED_UPDATED_AT = "2026-12-28T04:00:00.000Z";

/** Seeded appointment records showcasing realistic Nagpur patient activity. */
const SEED_APPOINTMENTS: readonly AppointmentRecord[] = [
  {
    id: "apt-seed-101",
    patientName: "Rohan Kulkarni",
    patientPhone: "+91 98231 44120",
    treatment: "Dental Implant",
    dateLabel: "Today, 28 Dec",
    slotId: "m-1030",
    slotLabel: "10:30 AM",
    patientCount: 1,
    estimatedFee: 25000,
    status: "Confirmed",
    source: "website",
    notes: "Dharampeth - Lower molar implant fixture planning",
    createdAt: "2026-12-28T03:10:00.000Z",
  },
  {
    id: "apt-seed-102",
    patientName: "Snehal Deshpande",
    patientPhone: "+91 97640 88215",
    treatment: "Painless Root Canal",
    dateLabel: "Today, 28 Dec",
    slotId: "m-1200",
    slotLabel: "12:00 PM",
    patientCount: 1,
    estimatedFee: 4500,
    status: "Pending",
    source: "website",
    notes: "Shankar Nagar - Cold sensitivity in lower left premolar",
    createdAt: "2026-12-28T03:25:00.000Z",
  },
  {
    id: "apt-seed-103",
    patientName: "Amitabh Joshi",
    patientPhone: "+91 94221 67043",
    treatment: "3D CBCT Scan",
    dateLabel: "Today, 28 Dec",
    slotId: "e-1730",
    slotLabel: "5:30 PM",
    patientCount: 1,
    estimatedFee: 2200,
    status: "Completed",
    source: "walk-in",
    notes: "Ramdaspeth - Pre-implant bone density imaging completed",
    createdAt: "2026-12-28T03:40:00.000Z",
  },
  {
    id: "apt-seed-104",
    patientName: "Priya Meshram",
    patientPhone: "+91 90112 33980",
    treatment: "Scaling & Polish",
    dateLabel: "Today, 28 Dec",
    slotId: "e-1900",
    slotLabel: "7:00 PM",
    patientCount: 2,
    estimatedFee: 3000,
    status: "Pending",
    source: "website",
    notes: "Civil Lines - Routine scaling visit for 2 family members",
    createdAt: "2026-12-28T03:55:00.000Z",
  },
] as const;

/** Seeded private Review Shield feedback showcasing realistic Nagpur patients. */
const SEED_PRIVATE_FEEDBACKS: readonly PrivateFeedback[] = [
  {
    id: "fb-seed-001",
    patientName: "Kavita Bhagat",
    phone: "+91 98451 22087",
    rating: 2,
    message:
      "My evening RCT appointment was delayed about 40 minutes because the doctor was in a procedure. The treatment itself was painless, but please share slot timings more accurately for Ramdaspeth patients travelling at night.",
    createdAt: "2026-12-27T10:15:00.000Z",
    status: "unread",
  },
  {
    id: "fb-seed-002",
    patientName: "Sunil Wankhede",
    phone: "+91 99700 41352",
    rating: 3,
    message:
      "Good clinic overall, the 3D CBCT report was explained well. However the parking beside Plot 14 was full on Saturday evening. Awaiting my implant quote via WhatsApp.",
    createdAt: "2026-12-26T09:05:00.000Z",
    status: "resolved",
  },
] as const;

/** Three seeded clinical demo cases using lightweight embedded SVG visuals. */
const SEED_SMILE_CASES: readonly SmileCase[] = [
  {
    id: "smile-demo-implants",
    title: "Single Molar Titanium Implant",
    treatmentCategory: "Dental Implants",
    durationLabel: "2 Visits",
    clinicalNote:
      "CBCT-guided titanium fixture placement with a custom abutment and screw-retained zirconia crown restoring balanced molar chewing.",
    beforeImage: DEMO_SMILE_IMAGES.implantBefore,
    afterImage: DEMO_SMILE_IMAGES.implantAfter,
    isDemoCase: true,
  },
  {
    id: "smile-demo-veneers",
    title: "Conservative Porcelain Veneers",
    treatmentCategory: "Smile Design & Veneers",
    durationLabel: "3 Visits",
    clinicalNote:
      "Digital shade matching and ultra-thin ceramic veneers to close the anterior midline gap and harmonize incisal symmetry.",
    beforeImage: DEMO_SMILE_IMAGES.veneerBefore,
    afterImage: DEMO_SMILE_IMAGES.veneerAfter,
    isDemoCase: true,
  },
  {
    id: "smile-demo-aligners",
    title: "Anterior Crowding Correction",
    treatmentCategory: "Invisible Aligners",
    durationLabel: "6 Months",
    clinicalNote:
      "Intraoral scan-planned clear aligner sequence guiding rotated incisors into a balanced parabolic arch for easier hygiene.",
    beforeImage: DEMO_SMILE_IMAGES.alignerBefore,
    afterImage: DEMO_SMILE_IMAGES.alignerAfter,
    isDemoCase: true,
  },
] as const;

/** Default clinic store snapshot used for SSR and Reset Demo Data. */
export const DEFAULT_CLINIC_STORE: ClinicStoreState = {
  schemaVersion: CLINIC_STORE_VERSION,
  updatedAt: SEED_UPDATED_AT,
  liveQueue: {
    waitingPatients: 2,
    estWaitMinutes: 10,
    statusLabel: "Open — Accepting Walk-Ins",
  },
  compliance: { ...DEFAULT_COMPLIANCE_SETTINGS },
  queueSchedule: { ...DEFAULT_QUEUE_SCHEDULE, closedDays: [...DEFAULT_QUEUE_SCHEDULE.closedDays] },
  profile: {
    clinicName: CLINIC_INFO.name,
    clinicFullName: CLINIC_INFO.fullName,
    locationShort: CLINIC_INFO.location,
    address: STUDIO_LOCATION.address,
    doctorName: DOCTOR_CREDENTIALS.name,
    doctorQualification: DOCTOR_CREDENTIALS.qualification,
    doctorExperience: "11+ Years Experience",
    registrationNumber: COMPLIANCE_META.registrationNumber,
    phoneDisplay: CLINIC_INFO.phoneDisplay,
    whatsappNumber: BOOKING_WHATSAPP_NUMBER,
    timings: STUDIO_LOCATION.timings,
    sundayNote: STUDIO_LOCATION.sundayNote,
    noticeBanner: "",
    googleMapsUrl: DEFAULT_GOOGLE_MAPS_URL,
    googleReviewUrl: "https://g.page/r/aarogya-dental-implant-studio-dharampeth-nagpur/review",
  },
  slots: BOOKING_TIME_SLOTS.map((slot) => ({
    id: slot.id,
    label: slot.label,
    period: slot.period,
    availability:
      slot.availability === "1 left" ||
      slot.availability === "2 left" ||
      slot.availability === "Full"
        ? slot.availability
        : "Available",
  })),
  procedures: RATE_PROCEDURES.map((proc) => ({
    id: proc.id,
    code: proc.code,
    category: proc.category,
    startingFee: proc.startingFee,
    title: {
      en: proc.title.en,
      mr: proc.title.mr,
      hi: proc.title.hi,
    },
    note: {
      en: proc.note.en,
      mr: proc.note.mr,
      hi: proc.note.hi,
    },
    visible: true,
  })),
  appointments: SEED_APPOINTMENTS.map((apt) => ({ ...apt })),
  privateFeedbacks: SEED_PRIVATE_FEEDBACKS.map((fb) => ({ ...fb })),
  quickSendLog: [],
  smileGalleryEnabled: true,
  smileCases: SEED_SMILE_CASES.map((item) => ({ ...item })),
};

/** Returns a fresh deep clone of the default demo clinic store. */
export function cloneDefaultClinicStore(
  timestamp?: string,
): ClinicStoreState {
  return {
    schemaVersion: CLINIC_STORE_VERSION,
    updatedAt: timestamp ?? SEED_UPDATED_AT,
    liveQueue: { ...DEFAULT_CLINIC_STORE.liveQueue },
    compliance: { ...DEFAULT_CLINIC_STORE.compliance },
    queueSchedule: {
      ...DEFAULT_CLINIC_STORE.queueSchedule,
      closedDays: [...DEFAULT_CLINIC_STORE.queueSchedule.closedDays],
    },
    profile: { ...DEFAULT_CLINIC_STORE.profile },
    slots: DEFAULT_CLINIC_STORE.slots.map((slot) => ({ ...slot })),
    procedures: DEFAULT_CLINIC_STORE.procedures.map((proc) => ({
      ...proc,
      title: { ...proc.title },
      note: { ...proc.note },
    })),
    appointments: DEFAULT_CLINIC_STORE.appointments.map((apt) => ({ ...apt })),
    privateFeedbacks: DEFAULT_CLINIC_STORE.privateFeedbacks.map(
      (fb) => ({ ...fb }),
    ),
    quickSendLog: [],
    smileGalleryEnabled: true,
    smileCases: SEED_SMILE_CASES.map((item) => ({ ...item })),
  };
}

/** Build a validated `tel:` href from a formatted phone string. */
export function buildTelHref(phoneDisplay: string): string {
  return buildSafeTelHref(phoneDisplay) ?? CLINIC_INFO.phoneHref;
}

/** Compute two-letter initials from a doctor's name (ignoring "Dr." prefix). */
export function deriveDoctorInitials(doctorName: string): string {
  const bounded = sanitizeStoredText(doctorName, STORE_LIMITS.doctorName);
  const withoutTitle = bounded.split(",")[0] ?? "";
  const cleaned = withoutTitle.replace(/\bdr\.?\b/gi, "").trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "DR";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/** Map a live queue status label to its semantic visual tone. */
export function getQueueTone(statusLabel: string): QueueTone {
  const lower = statusLabel.toLowerCase();
  if (lower.includes("closed")) return "closed";
  if (
    lower.includes("procedure") ||
    lower.includes("break") ||
    lower.includes("emergency") ||
    lower.includes("busy") ||
    lower.includes("delay")
  ) {
    return "busy";
  }
  return "open";
}

/** Produce a compact header status string from the live queue state. */
export function formatLiveQueueText(queue: LiveQueueState): string {
  const tone = getQueueTone(queue.statusLabel);
  const count = Math.max(0, Math.round(queue.waitingPatients));
  const wait = Math.max(0, Math.round(queue.estWaitMinutes));
  const patientWord = count === 1 ? "Patient" : "Patients";

  if (tone === "closed") {
    return queue.statusLabel;
  }

  if (tone === "busy") {
    const waitPart = wait > 0 ? ` • ~${wait}m` : "";
    return `${queue.statusLabel} • ${count} waiting${waitPart}`;
  }

  if (count === 0) {
    return "Live Queue: No Wait • Walk-Ins Welcome";
  }

  return `Live Queue: ${count} ${patientWord} • ~${wait}m wait`;
}

/**
 * Estimate an INR fee for a requested treatment using live procedure fees.
 * Falls back to realistic defaults if a procedure has been renamed or removed.
 */
export function estimateTreatmentFee(
  treatment: string,
  procedures: readonly ClinicProcedure[],
  patientCount = 1,
): number {
  const normalized = sanitizeStoredText(treatment, STORE_LIMITS.treatment).toLowerCase();
  const safeCount = Number.isFinite(patientCount) ? patientCount : 1;
  const count = Math.max(1, Math.min(4, Math.round(safeCount)));

  const matchByTitle = normalized
    ? procedures.find((proc) => {
        const en = proc.title.en.trim().toLowerCase();
        if (!en) return false;
        return en === normalized || en.includes(normalized) || normalized.includes(en);
      })
    : undefined;

  if (matchByTitle) {
    return Math.round(matchByTitle.startingFee * count);
  }

  const keywordToId: Array<[string, string, number]> = [
    ["implant", "titanium-implant", 25000],
    ["root canal", "root-canal", 4500],
    ["rct", "root-canal", 4500],
    ["cbct", "cbct-scan", 2200],
    ["x-ray", "rvg-xray", 350],
    ["rvg", "rvg-xray", 350],
    ["scal", "scaling", 1500],
    ["crown", "zirconia-crown", 8500],
    ["zirconia", "zirconia-crown", 8500],
    ["filling", "composite-filling", 1200],
    ["aligner", "consultation", 18000],
    ["consult", "consultation", 500],
  ];

  for (const [keyword, procId, fallback] of keywordToId) {
    if (!normalized.includes(keyword)) continue;
    if (keyword === "aligner") {
      return Math.round(fallback * count);
    }
    const found = procedures.find((proc) => proc.id === procId);
    return Math.round((found?.startingFee ?? fallback) * count);
  }

  return Math.round(500 * count);
}

/** Generate a unique readable ID safe inside event handlers only. */
export function createStoreId(prefix: string): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

/** Compute the next 2-digit procedure code (e.g. "09"). */
export function getNextProcedureCode(
  procedures: readonly ClinicProcedure[],
): string {
  let maxCode = 0;
  for (const proc of procedures) {
    const parsed = Number.parseInt(proc.code, 10);
    if (Number.isFinite(parsed) && parsed > maxCode) {
      maxCode = parsed;
    }
  }
  return String(maxCode + 1).padStart(2, "0");
}

/** Runtime type guard for discrete slot availability values. */
export function isValidSlotAvailability(value: unknown): value is SlotAvailability {
  return typeof value === "string" && VALID_AVAILABILITY.has(value as SlotAvailability);
}

/** Runtime type guard for appointment workflow statuses. */
export function isValidAppointmentStatus(value: unknown): value is AppointmentStatus {
  return typeof value === "string" && VALID_STATUSES.has(value as AppointmentStatus);
}

/** Runtime type guard for rate card price display modes. */
export function isValidRateCardPriceMode(
  value: unknown,
): value is RateCardPriceMode {
  return (
    typeof value === "string" &&
    RATE_CARD_PRICE_MODES.includes(value as RateCardPriceMode)
  );
}

/** Runtime type guard for explicit 3-way OPD schedule override modes. */
export function isValidOpdOverrideMode(
  value: unknown,
): value is OpdOverrideMode {
  return (
    typeof value === "string" &&
    VALID_OPD_OVERRIDE_MODES.has(value as OpdOverrideMode)
  );
}

/** Runtime type guard for rate card procedure categories. */
export function isValidProcedureCategory(
  value: unknown,
): value is Exclude<RateCategory, "all"> {
  return (
    typeof value === "string" &&
    VALID_CATEGORIES.has(value as Exclude<RateCategory, "all">)
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    return false;
  }
  const proto: unknown = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function getOwn(record: Record<string, unknown>, key: string): unknown {
  if (isDangerousKey(key) || !Object.hasOwn(record, key)) return undefined;
  return record[key];
}

function toSafeStoredString(
  value: unknown,
  fallback: string,
  maxLength: number,
): string {
  if (typeof value !== "string") return fallback;
  const cleaned = sanitizeStoredText(value, maxLength);
  return cleaned || fallback;
}

function toSafeOptionalStoredString(
  value: unknown,
  fallback: string,
  maxLength: number,
): string {
  if (typeof value !== "string") return fallback;
  return sanitizeStoredText(value, maxLength);
}

function toSafeNumber(
  value: unknown,
  fallback: number,
  min: number,
  max: number,
): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
}

function toSafeTimestamp(value: unknown, fallback: string): string {
  if (typeof value !== "string") return fallback;
  const cleaned = sanitizeStoredText(value, STORE_LIMITS.createdAt);
  if (!cleaned) return fallback;
  const parsed = Date.parse(cleaned);
  return Number.isFinite(parsed) ? cleaned : fallback;
}

function normalizeWhatsAppForLiveEdit(raw: string, fallback: string): string {
  const digits = sanitizePhoneDigits(raw);
  const next = digits.length === 10 ? `91${digits}` : digits;
  return next || fallback;
}

/** Merge a partial live queue update using explicit field allowlisting and clamping. */
export function applyLiveQueuePatch(
  prev: LiveQueueState,
  patch: Partial<LiveQueueState>,
): LiveQueueState {
  if (!isRecord(patch)) return prev;
  const waiting = getOwn(patch, "waitingPatients");
  const waitMins = getOwn(patch, "estWaitMinutes");
  const statusRaw = getOwn(patch, "statusLabel");
  return {
    waitingPatients:
      waiting !== undefined
        ? toSafeNumber(waiting, prev.waitingPatients, 0, STORE_LIMITS.maxWaitingPatients)
        : prev.waitingPatients,
    estWaitMinutes:
      waitMins !== undefined
        ? toSafeNumber(waitMins, prev.estWaitMinutes, 0, STORE_LIMITS.maxWaitMinutes)
        : prev.estWaitMinutes,
    statusLabel:
      typeof statusRaw === "string"
        ? sanitizeInlineText(statusRaw, STORE_LIMITS.statusLabel) ||
          prev.statusLabel
        : prev.statusLabel,
  };
}

const TIME_PATTERN = /^([01]\d|2[0-3]):([0-5]\d)$/;

/** Parse a 24h "HH:MM" string into minutes-from-midnight, or null when invalid. */
function parseOpdTime(value: string): number | null {
  const match = TIME_PATTERN.exec(value);
  if (!match) return null;
  return Number.parseInt(match[1], 10) * 60 + Number.parseInt(match[2], 10);
}

/** Merge a partial compliance visibility update with explicit field allowlisting. */
export function applyCompliancePatch(
  prev: ClinicComplianceSettings,
  patch: Partial<ClinicComplianceSettings>,
): ClinicComplianceSettings {
  if (!isRecord(patch)) return prev;
  const trustRaw = getOwn(patch, "showTrustMetrics");
  const badgeRaw = getOwn(patch, "showBundleSavingsBadge");
  const modeRaw = getOwn(patch, "rateCardPriceMode");
  return {
    showTrustMetrics:
      typeof trustRaw === "boolean" ? trustRaw : prev.showTrustMetrics,
    showBundleSavingsBadge:
      typeof badgeRaw === "boolean" ? badgeRaw : prev.showBundleSavingsBadge,
    rateCardPriceMode: isValidRateCardPriceMode(modeRaw)
      ? modeRaw
      : prev.rateCardPriceMode,
  };
}

/** Merge a partial queue schedule update with enum allowlisting, time validation, and day clamping. */
export function applyQueueSchedulePatch(
  prev: QueueScheduleSettings,
  patch: Partial<QueueScheduleSettings>,
): QueueScheduleSettings {
  if (!isRecord(patch)) return prev;
  const modeRaw = getOwn(patch, "overrideMode");
  const autoRaw = getOwn(patch, "autoOpdSchedule");
  const closedRaw = getOwn(patch, "closedDays");

  let overrideMode: OpdOverrideMode = prev.overrideMode;
  let autoOpdSchedule: boolean = prev.autoOpdSchedule;

  if (modeRaw !== undefined) {
    if (isValidOpdOverrideMode(modeRaw)) {
      overrideMode = modeRaw;
      autoOpdSchedule = modeRaw === "auto";
    }
  } else if (typeof autoRaw === "boolean") {
    autoOpdSchedule = autoRaw;
    overrideMode = autoRaw ? "auto" : "force_open";
  }

  const pickTime = (
    key: "morningStart" | "morningEnd" | "eveningStart" | "eveningEnd",
    fallback: string,
  ): string => {
    const raw = getOwn(patch, key);
    if (typeof raw === "string" && parseOpdTime(raw) !== null) return raw;
    return fallback;
  };

  let closedDays = prev.closedDays;
  if (Array.isArray(closedRaw)) {
    const days = new Set<number>();
    for (const entry of closedRaw) {
      if (typeof entry === "number" && Number.isInteger(entry)) {
        days.add(((entry % 7) + 7) % 7);
      }
    }
    closedDays = Array.from(days).sort((a, b) => a - b);
  }

  return {
    overrideMode,
    autoOpdSchedule,
    morningStart: pickTime("morningStart", prev.morningStart),
    morningEnd: pickTime("morningEnd", prev.morningEnd),
    eveningStart: pickTime("eveningStart", prev.eveningStart),
    eveningEnd: pickTime("eveningEnd", prev.eveningEnd),
    closedDays,
  };
}

/**
 * Read a sanitized http(s) URL field from a patch object. Only well-formed
 * `http:`/`https:` URLs are accepted; an explicitly cleared empty string is also
 * honored, while any other value keeps the previous profile entry.
 */
function safeUrlPatch(
  raw: unknown,
  key: "googleMapsUrl" | "googleReviewUrl",
  prev: ClinicProfile,
  maxLength: number,
): string {
  if (typeof raw !== "string") return prev[key];
  const cleaned = sanitizeInlineText(raw, maxLength);
  if (cleaned === "" || isSafeHttpUrl(cleaned)) {
    return cleaned;
  }
  return prev[key];
}

/** Merge a partial profile update using explicit field allowlisting and length bounds. */
export function applyProfilePatch(
  prev: ClinicProfile,
  patch: Partial<ClinicProfile>,
): ClinicProfile {
  if (!isRecord(patch)) return prev;
  const pickInline = (key: keyof ClinicProfile, maxLen: number): string => {
    const val = getOwn(patch, key);
    return typeof val === "string" ? sanitizeInlineText(val, maxLen) : prev[key];
  };
  const waRaw = getOwn(patch, "whatsappNumber");

  return {
    clinicName: pickInline("clinicName", STORE_LIMITS.clinicName),
    clinicFullName: pickInline("clinicFullName", STORE_LIMITS.clinicFullName),
    locationShort: pickInline("locationShort", STORE_LIMITS.locationShort),
    address: pickInline("address", STORE_LIMITS.address),
    doctorName: pickInline("doctorName", STORE_LIMITS.doctorName),
    doctorQualification: pickInline(
      "doctorQualification",
      STORE_LIMITS.doctorQualification,
    ),
    doctorExperience: pickInline("doctorExperience", STORE_LIMITS.doctorExperience),
    registrationNumber: pickInline(
      "registrationNumber",
      STORE_LIMITS.registrationNumber,
    ),
    phoneDisplay: pickInline("phoneDisplay", STORE_LIMITS.phoneDisplay),
    whatsappNumber:
      typeof waRaw === "string"
        ? normalizeWhatsAppForLiveEdit(waRaw, prev.whatsappNumber)
        : prev.whatsappNumber,
    timings: pickInline("timings", STORE_LIMITS.timings),
    sundayNote: pickInline("sundayNote", STORE_LIMITS.sundayNote),
    noticeBanner: pickInline("noticeBanner", STORE_LIMITS.noticeBanner),
    googleMapsUrl: safeUrlPatch(
      getOwn(patch, "googleMapsUrl"),
      "googleMapsUrl",
      prev,
      STORE_LIMITS.mapsUrl,
    ),
    googleReviewUrl: safeUrlPatch(
      getOwn(patch, "googleReviewUrl"),
      "googleReviewUrl",
      prev,
      STORE_LIMITS.reviewUrl,
    ),
  };
}

/** Merge a partial procedure update using explicit field allowlisting and clamping. */
export function applyProcedurePatch(
  prev: ClinicProcedure,
  patch: Partial<Omit<ClinicProcedure, "id">>,
): ClinicProcedure {
  if (!isRecord(patch)) return prev;
  const codeRaw = getOwn(patch, "code");
  const categoryRaw = getOwn(patch, "category");
  const feeRaw = getOwn(patch, "startingFee");
  const titleRaw = getOwn(patch, "title");
  const noteRaw = getOwn(patch, "note");
  const visibleRaw = getOwn(patch, "visible");

  const nextTitle: Record<RateLanguage, string> = isRecord(titleRaw)
    ? {
        en:
          typeof getOwn(titleRaw, "en") === "string"
            ? sanitizeInlineText(
                getOwn(titleRaw, "en") as string,
                STORE_LIMITS.procedureTitle,
              )
            : prev.title.en,
        mr:
          typeof getOwn(titleRaw, "mr") === "string"
            ? sanitizeInlineText(
                getOwn(titleRaw, "mr") as string,
                STORE_LIMITS.procedureTitle,
              )
            : prev.title.mr,
        hi:
          typeof getOwn(titleRaw, "hi") === "string"
            ? sanitizeInlineText(
                getOwn(titleRaw, "hi") as string,
                STORE_LIMITS.procedureTitle,
              )
            : prev.title.hi,
      }
    : prev.title;

  const nextNote: Record<RateLanguage, string> = isRecord(noteRaw)
    ? {
        en:
          typeof getOwn(noteRaw, "en") === "string"
            ? sanitizeInlineText(
                getOwn(noteRaw, "en") as string,
                STORE_LIMITS.procedureNote,
              )
            : prev.note.en,
        mr:
          typeof getOwn(noteRaw, "mr") === "string"
            ? sanitizeInlineText(
                getOwn(noteRaw, "mr") as string,
                STORE_LIMITS.procedureNote,
              )
            : prev.note.mr,
        hi:
          typeof getOwn(noteRaw, "hi") === "string"
            ? sanitizeInlineText(
                getOwn(noteRaw, "hi") as string,
                STORE_LIMITS.procedureNote,
              )
            : prev.note.hi,
      }
    : prev.note;

  return {
    id: prev.id,
    code:
      typeof codeRaw === "string"
        ? sanitizeInlineText(codeRaw, STORE_LIMITS.code)
        : prev.code,
    category: isValidProcedureCategory(categoryRaw)
      ? categoryRaw
      : prev.category,
    startingFee:
      feeRaw !== undefined
        ? toSafeNumber(feeRaw, prev.startingFee, 0, STORE_LIMITS.maxFee)
        : prev.startingFee,
    title: nextTitle,
    note: nextNote,
    visible: typeof visibleRaw === "boolean" ? visibleRaw : prev.visible,
  };
}

function normalizeLiveQueue(value: unknown): LiveQueueState {
  const def = DEFAULT_CLINIC_STORE.liveQueue;
  if (!isRecord(value)) return { ...def };
  return {
    waitingPatients: toSafeNumber(
      getOwn(value, "waitingPatients"),
      def.waitingPatients,
      0,
      STORE_LIMITS.maxWaitingPatients,
    ),
    estWaitMinutes: toSafeNumber(
      getOwn(value, "estWaitMinutes"),
      def.estWaitMinutes,
      0,
      STORE_LIMITS.maxWaitMinutes,
    ),
    statusLabel: toSafeStoredString(
      getOwn(value, "statusLabel"),
      def.statusLabel,
      STORE_LIMITS.statusLabel,
    ),
  };
}

function normalizeCompliance(value: unknown): ClinicComplianceSettings {
  const def = DEFAULT_COMPLIANCE_SETTINGS;
  if (!isRecord(value)) return { ...def };
  const trustRaw = getOwn(value, "showTrustMetrics");
  const badgeRaw = getOwn(value, "showBundleSavingsBadge");
  const modeRaw = getOwn(value, "rateCardPriceMode");
  return {
    showTrustMetrics:
      typeof trustRaw === "boolean" ? trustRaw : def.showTrustMetrics,
    showBundleSavingsBadge:
      typeof badgeRaw === "boolean" ? badgeRaw : def.showBundleSavingsBadge,
    rateCardPriceMode: isValidRateCardPriceMode(modeRaw)
      ? modeRaw
      : def.rateCardPriceMode,
  };
}

function normalizeQueueSchedule(
  value: unknown,
): QueueScheduleSettings {
  const def = DEFAULT_QUEUE_SCHEDULE;
  if (!isRecord(value)) {
    return { ...def, closedDays: [...def.closedDays] };
  }
  const modeRaw = getOwn(value, "overrideMode");
  const autoRaw = getOwn(value, "autoOpdSchedule");
  const closedRaw = getOwn(value, "closedDays");

  let overrideMode: OpdOverrideMode;
  let autoOpdSchedule: boolean;
  if (isValidOpdOverrideMode(modeRaw)) {
    overrideMode = modeRaw;
    autoOpdSchedule = modeRaw === "auto";
  } else {
    autoOpdSchedule =
      typeof autoRaw === "boolean" ? autoRaw : def.autoOpdSchedule;
    overrideMode = autoOpdSchedule ? "auto" : "force_open";
  }

  const pickTime = (key: string, fallback: string): string => {
    const raw = getOwn(value, key);
    if (typeof raw === "string" && parseOpdTime(raw) !== null) return raw;
    return fallback;
  };

  let closedDays: number[];
  if (Array.isArray(closedRaw)) {
    const days = new Set<number>();
    for (const entry of closedRaw) {
      if (typeof entry === "number" && Number.isInteger(entry)) {
        days.add(((entry % 7) + 7) % 7);
      }
    }
    closedDays = Array.from(days).sort((a, b) => a - b);
  } else {
    closedDays = [...def.closedDays];
  }

  return {
    overrideMode,
    autoOpdSchedule,
    morningStart: pickTime("morningStart", def.morningStart),
    morningEnd: pickTime("morningEnd", def.morningEnd),
    eveningStart: pickTime("eveningStart", def.eveningStart),
    eveningEnd: pickTime("eveningEnd", def.eveningEnd),
    closedDays,
  };
}

function normalizeProfile(value: unknown): ClinicProfile {
  const def = DEFAULT_CLINIC_STORE.profile;
  if (!isRecord(value)) return { ...def };
  const rawWa = getOwn(value, "whatsappNumber");
  const normalizedWa =
    typeof rawWa === "string" ? normalizeWhatsAppDigits(rawWa) : "";

  return {
    clinicName: toSafeStoredString(
      getOwn(value, "clinicName"),
      def.clinicName,
      STORE_LIMITS.clinicName,
    ),
    clinicFullName: toSafeStoredString(
      getOwn(value, "clinicFullName"),
      def.clinicFullName,
      STORE_LIMITS.clinicFullName,
    ),
    locationShort: toSafeStoredString(
      getOwn(value, "locationShort"),
      def.locationShort,
      STORE_LIMITS.locationShort,
    ),
    address: toSafeStoredString(
      getOwn(value, "address"),
      def.address,
      STORE_LIMITS.address,
    ),
    doctorName: toSafeStoredString(
      getOwn(value, "doctorName"),
      def.doctorName,
      STORE_LIMITS.doctorName,
    ),
    doctorQualification: toSafeStoredString(
      getOwn(value, "doctorQualification"),
      def.doctorQualification,
      STORE_LIMITS.doctorQualification,
    ),
    doctorExperience: toSafeStoredString(
      getOwn(value, "doctorExperience"),
      def.doctorExperience,
      STORE_LIMITS.doctorExperience,
    ),
    registrationNumber: toSafeStoredString(
      getOwn(value, "registrationNumber"),
      def.registrationNumber,
      STORE_LIMITS.registrationNumber,
    ),
    phoneDisplay: toSafeStoredString(
      getOwn(value, "phoneDisplay"),
      def.phoneDisplay,
      STORE_LIMITS.phoneDisplay,
    ),
    whatsappNumber: normalizedWa || def.whatsappNumber,
    timings: toSafeStoredString(
      getOwn(value, "timings"),
      def.timings,
      STORE_LIMITS.timings,
    ),
    sundayNote: toSafeStoredString(
      getOwn(value, "sundayNote"),
      def.sundayNote,
      STORE_LIMITS.sundayNote,
    ),
    noticeBanner: toSafeOptionalStoredString(
      getOwn(value, "noticeBanner"),
      def.noticeBanner,
      STORE_LIMITS.noticeBanner,
    ),
    googleMapsUrl: safeStoredHttpUrl(
      getOwn(value, "googleMapsUrl"),
      def.googleMapsUrl,
      STORE_LIMITS.mapsUrl,
    ),
    googleReviewUrl: safeStoredHttpUrl(
      getOwn(value, "googleReviewUrl"),
      def.googleReviewUrl,
      STORE_LIMITS.reviewUrl,
    ),
  };
}

/**
 * Hydrate a stored http(s) URL field safely: only well-formed URLs survive,
 * any other input (including prototype-pollution keys or script payloads)
 * falls back to the default. Empty strings are honored as cleared values.
 */
function safeStoredHttpUrl(
  value: unknown,
  fallback: string,
  maxLength: number,
): string {
  if (typeof value !== "string") return fallback;
  const cleaned = sanitizeStoredText(value, maxLength);
  if (cleaned === "") return "";
  if (!isSafeHttpUrl(cleaned)) return fallback;
  return cleaned;
}

/** Normalize the admin's recent zero-API WhatsApp quick-send log array. */
function normalizeQuickSendLog(value: unknown): QuickSendLogEntry[] {
  if (!Array.isArray(value)) return [];

  const parsed: QuickSendLogEntry[] = [];
  const seenIds = new Set<string>();
  for (const item of value) {
    if (parsed.length >= STORE_LIMITS.maxQuickSendLog) break;
    if (!isRecord(item)) continue;

    const id = toSafeOptionalStoredString(
      getOwn(item, "id"),
      "",
      STORE_LIMITS.id,
    );
    const patientName = toSafeOptionalStoredString(
      getOwn(item, "patientName"),
      "",
      STORE_LIMITS.patientName,
    );
    const phoneRaw = toSafeOptionalStoredString(
      getOwn(item, "phone10"),
      "",
      STORE_LIMITS.patientPhone,
    );
    if (!id || seenIds.has(id) || !patientName || !isValidIndianPhone10(phoneRaw)) {
      continue;
    }

    const templateRaw = getOwn(item, "template");
    const template =
      isValidCareTemplate(templateRaw)
        ? templateRaw
        : "followup";

    seenIds.add(id);
    parsed.push({
      id,
      patientName,
      phone10: phoneRaw,
      template,
      createdAt: toSafeTimestamp(getOwn(item, "createdAt"), SEED_UPDATED_AT),
    });
  }

  return parsed;
}

/** Normalize the private 1–3 star Review Shield feedback inbox array. */
function normalizePrivateFeedbacks(value: unknown): PrivateFeedback[] {
  if (!Array.isArray(value)) {
    return DEFAULT_CLINIC_STORE.privateFeedbacks.map((fb) => ({ ...fb }));
  }

  const parsed: PrivateFeedback[] = [];
  const seenIds = new Set<string>();
  for (const item of value) {
    if (parsed.length >= STORE_LIMITS.maxPrivateFeedbacks) break;
    if (!isRecord(item)) continue;

    const id = toSafeOptionalStoredString(
      getOwn(item, "id"),
      "",
      STORE_LIMITS.id,
    );
    const patientName = toSafeOptionalStoredString(
      getOwn(item, "patientName"),
      "",
      STORE_LIMITS.patientName,
    );
    if (!id || !patientName || seenIds.has(id)) continue;

    const ratingRaw = getOwn(item, "rating");
    const rating: FeedbackRating =
      ratingRaw === 1 || ratingRaw === 2 || ratingRaw === 3
        ? ratingRaw
        : 3;
    const messageRaw = toSafeOptionalStoredString(
      getOwn(item, "message"),
      "",
      STORE_LIMITS.feedbackMessage,
    );
    const statusRaw = getOwn(item, "status");
    const status: PrivateFeedback["status"] =
      statusRaw === "resolved" ? "resolved" : "unread";

    seenIds.add(id);
    parsed.push({
      id,
      patientName,
      phone: toSafeOptionalStoredString(
        getOwn(item, "phone"),
        "",
        STORE_LIMITS.patientPhone,
      ),
      rating,
      message: messageRaw,
      createdAt: toSafeTimestamp(getOwn(item, "createdAt"), SEED_UPDATED_AT),
      status,
    });
  }

  return parsed;
}

function normalizeSlots(value: unknown): ClinicTimeSlot[] {
  if (!Array.isArray(value) || value.length === 0) {
    return DEFAULT_CLINIC_STORE.slots.map((slot) => ({ ...slot }));
  }

  const parsed: ClinicTimeSlot[] = [];
  const seenIds = new Set<string>();
  for (const item of value) {
    if (parsed.length >= STORE_LIMITS.maxSlots) break;
    if (!isRecord(item)) continue;
    const id = toSafeOptionalStoredString(
      getOwn(item, "id"),
      "",
      STORE_LIMITS.slotId,
    );
    const label = toSafeOptionalStoredString(
      getOwn(item, "label"),
      "",
      STORE_LIMITS.slotLabel,
    );
    if (!id || !label || seenIds.has(id)) continue;

    const periodRaw = getOwn(item, "period");
    const period: SlotPeriod = periodRaw === "Evening" ? "Evening" : "Morning";
    const availabilityRaw = getOwn(item, "availability");
    const availability: SlotAvailability = isValidSlotAvailability(availabilityRaw)
      ? availabilityRaw
      : "Available";

    seenIds.add(id);
    parsed.push({ id, label, period, availability });
  }

  return parsed.length > 0
    ? parsed
    : DEFAULT_CLINIC_STORE.slots.map((slot) => ({ ...slot }));
}

function normalizeLocalized(
  value: unknown,
  fallback: Record<RateLanguage, string>,
  maxLength: number,
): Record<RateLanguage, string> {
  if (!isRecord(value)) return { ...fallback };
  const en = toSafeStoredString(getOwn(value, "en"), fallback.en, maxLength);
  const mr = toSafeStoredString(getOwn(value, "mr"), en, maxLength);
  const hi = toSafeStoredString(getOwn(value, "hi"), en, maxLength);
  return { en, mr, hi };
}

function normalizeProcedures(value: unknown): ClinicProcedure[] {
  if (!Array.isArray(value)) {
    return DEFAULT_CLINIC_STORE.procedures.map((proc) => ({
      ...proc,
      title: { ...proc.title },
      note: { ...proc.note },
    }));
  }

  const parsed: ClinicProcedure[] = [];
  const seenIds = new Set<string>();
  for (const item of value) {
    if (parsed.length >= STORE_LIMITS.maxProcedures) break;
    if (!isRecord(item)) continue;
    const id = toSafeOptionalStoredString(
      getOwn(item, "id"),
      "",
      STORE_LIMITS.id,
    );
    if (!id || seenIds.has(id)) continue;

    const code = toSafeStoredString(getOwn(item, "code"), "00", STORE_LIMITS.code);
    const catRaw = getOwn(item, "category");
    const category = isValidProcedureCategory(catRaw) ? catRaw : "diagnostics";
    const startingFee = toSafeNumber(
      getOwn(item, "startingFee"),
      500,
      0,
      STORE_LIMITS.maxFee,
    );
    const title = normalizeLocalized(
      getOwn(item, "title"),
      {
        en: "Procedure",
        mr: "उपचार",
        hi: "उपचार",
      },
      STORE_LIMITS.procedureTitle,
    );
    const note = normalizeLocalized(
      getOwn(item, "note"),
      {
        en: "Clinical consultation and care plan",
        mr: "तपासणी व उपचार मार्गदर्शन",
        hi: "जांच और उपचार परामर्श",
      },
      STORE_LIMITS.procedureNote,
    );
    const visibleRaw = getOwn(item, "visible");
    const visible = typeof visibleRaw === "boolean" ? visibleRaw : true;

    seenIds.add(id);
    parsed.push({ id, code, category, startingFee, title, note, visible });
  }

  return parsed;
}

function normalizeAppointments(value: unknown): AppointmentRecord[] {
  if (!Array.isArray(value)) {
    return DEFAULT_CLINIC_STORE.appointments.map((apt) => ({ ...apt }));
  }

  const parsed: AppointmentRecord[] = [];
  const seenIds = new Set<string>();
  for (const item of value) {
    if (parsed.length >= STORE_LIMITS.maxAppointments) break;
    if (!isRecord(item)) continue;
    const id = toSafeOptionalStoredString(
      getOwn(item, "id"),
      "",
      STORE_LIMITS.id,
    );
    const patientName = toSafeOptionalStoredString(
      getOwn(item, "patientName"),
      "",
      STORE_LIMITS.patientName,
    );
    if (!id || !patientName || seenIds.has(id)) continue;

    const statusRaw = getOwn(item, "status");
    const status = isValidAppointmentStatus(statusRaw) ? statusRaw : "Pending";
    const sourceRaw = getOwn(item, "source");
    const source: AppointmentSource =
      sourceRaw === "walk-in" ? "walk-in" : "website";
    const notes = toSafeOptionalStoredString(
      getOwn(item, "notes"),
      "",
      STORE_LIMITS.notes,
    );

    seenIds.add(id);
    parsed.push({
      id,
      patientName,
      patientPhone: toSafeOptionalStoredString(
        getOwn(item, "patientPhone"),
        "",
        STORE_LIMITS.patientPhone,
      ),
      treatment: toSafeStoredString(
        getOwn(item, "treatment"),
        "Consultation",
        STORE_LIMITS.treatment,
      ),
      dateLabel: toSafeStoredString(
        getOwn(item, "dateLabel"),
        "Today",
        STORE_LIMITS.dateLabel,
      ),
      slotId: toSafeOptionalStoredString(
        getOwn(item, "slotId"),
        "",
        STORE_LIMITS.slotId,
      ),
      slotLabel: toSafeStoredString(
        getOwn(item, "slotLabel"),
        "10:30 AM",
        STORE_LIMITS.slotLabel,
      ),
      patientCount: toSafeNumber(
        getOwn(item, "patientCount"),
        1,
        1,
        STORE_LIMITS.maxPatientCount,
      ),
      estimatedFee: toSafeNumber(
        getOwn(item, "estimatedFee"),
        500,
        0,
        STORE_LIMITS.maxFee,
      ),
      status,
      source,
      notes: notes || undefined,
      createdAt: toSafeTimestamp(getOwn(item, "createdAt"), SEED_UPDATED_AT),
    });
  }

  return parsed;
}

/**
 * Validate a Smile Gallery image source against an explicit safe allowlist:
 * built-in trusted demo SVGs, credential-free `https://` URLs, or base64
 * JPEG/PNG/WebP data URLs. Rejects `javascript:`, `http://`, arbitrary SVGs,
 * and oversized strings.
 */
export function isSafeStoredSmileImage(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  return (
    isTrustedDemoSmileImage(trimmed) ||
    isSafeRasterDataUrl(trimmed) ||
    isSafeHttpsImageUrl(trimmed)
  );
}

/** Merge a partial Smile Case update with strict field allowlisting & image checks. */
export function applySmileCasePatch(
  prev: SmileCase,
  patch: Partial<Omit<SmileCase, "id">>,
): SmileCase {
  if (!isRecord(patch)) return prev;
  const titleRaw = getOwn(patch, "title");
  const categoryRaw = getOwn(patch, "treatmentCategory");
  const durationRaw = getOwn(patch, "durationLabel");
  const noteRaw = getOwn(patch, "clinicalNote");
  const beforeRaw = getOwn(patch, "beforeImage");
  const afterRaw = getOwn(patch, "afterImage");
  const demoRaw = getOwn(patch, "isDemoCase");

  const nextBefore = isSafeStoredSmileImage(beforeRaw)
    ? beforeRaw.trim()
    : prev.beforeImage;
  const nextAfter = isSafeStoredSmileImage(afterRaw)
    ? afterRaw.trim()
    : prev.afterImage;

  const imagesAreDemo =
    isTrustedDemoSmileImage(nextBefore) && isTrustedDemoSmileImage(nextAfter);

  return {
    id: prev.id,
    title:
      typeof titleRaw === "string"
        ? sanitizeStoredText(titleRaw, STORE_LIMITS.smileTitle) || prev.title
        : prev.title,
    treatmentCategory:
      typeof categoryRaw === "string"
        ? sanitizeStoredText(categoryRaw, STORE_LIMITS.smileCategory) ||
          prev.treatmentCategory
        : prev.treatmentCategory,
    durationLabel:
      typeof durationRaw === "string"
        ? sanitizeStoredText(durationRaw, STORE_LIMITS.smileDuration) ||
          prev.durationLabel
        : prev.durationLabel,
    clinicalNote:
      typeof noteRaw === "string"
        ? sanitizeMessageText(noteRaw, STORE_LIMITS.smileNote)
        : prev.clinicalNote,
    beforeImage: nextBefore,
    afterImage: nextAfter,
    isDemoCase: typeof demoRaw === "boolean" ? demoRaw : imagesAreDemo,
  };
}

/** Normalize the Smile Gallery case list (capped at 6, safe images only). */
function normalizeSmileCases(value: unknown): SmileCase[] {
  if (!Array.isArray(value)) {
    return SEED_SMILE_CASES.map((item) => ({ ...item }));
  }

  const parsed: SmileCase[] = [];
  const seenIds = new Set<string>();
  for (const item of value) {
    if (parsed.length >= STORE_LIMITS.maxSmileCases) break;
    if (!isRecord(item)) continue;

    const id = toSafeOptionalStoredString(
      getOwn(item, "id"),
      "",
      STORE_LIMITS.id,
    );
    const title = toSafeOptionalStoredString(
      getOwn(item, "title"),
      "",
      STORE_LIMITS.smileTitle,
    );
    const beforeImage = getOwn(item, "beforeImage");
    const afterImage = getOwn(item, "afterImage");

    if (
      !id ||
      seenIds.has(id) ||
      !title ||
      !isSafeStoredSmileImage(beforeImage) ||
      !isSafeStoredSmileImage(afterImage)
    ) {
      continue;
    }

    const demoRaw = getOwn(item, "isDemoCase");
    const trimmedBefore = beforeImage.trim();
    const trimmedAfter = afterImage.trim();
    const isDemoCase =
      typeof demoRaw === "boolean"
        ? demoRaw
        : isTrustedDemoSmileImage(trimmedBefore) &&
          isTrustedDemoSmileImage(trimmedAfter);

    seenIds.add(id);
    parsed.push({
      id,
      title,
      treatmentCategory: toSafeStoredString(
        getOwn(item, "treatmentCategory"),
        "Dental Implants",
        STORE_LIMITS.smileCategory,
      ),
      durationLabel: toSafeStoredString(
        getOwn(item, "durationLabel"),
        "2 Visits",
        STORE_LIMITS.smileDuration,
      ),
      clinicalNote:
        typeof getOwn(item, "clinicalNote") === "string"
          ? sanitizeMessageText(
              getOwn(item, "clinicalNote") as string,
              STORE_LIMITS.smileNote,
            )
          : "",
      beforeImage: trimmedBefore,
      afterImage: trimmedAfter,
      isDemoCase,
    });
  }

  return parsed;
}

/** Validate and normalize an unknown JSON payload into a safe ClinicStoreState. */
export function normalizeClinicStore(raw: unknown): ClinicStoreState | null {
  if (!isRecord(raw)) return null;
  if (getOwn(raw, "schemaVersion") !== CLINIC_STORE_VERSION) return null;

  const liveQueueRaw = getOwn(raw, "liveQueue");
  const profileRaw = getOwn(raw, "profile");
  const slotsRaw = getOwn(raw, "slots");
  const proceduresRaw = getOwn(raw, "procedures");
  const appointmentsRaw = getOwn(raw, "appointments");
  const quickSendLogRaw = getOwn(raw, "quickSendLog");
  const galleryEnabledRaw = getOwn(raw, "smileGalleryEnabled");

  if (
    !isRecord(liveQueueRaw) ||
    !isRecord(profileRaw) ||
    !Array.isArray(slotsRaw) ||
    !Array.isArray(proceduresRaw) ||
    !Array.isArray(appointmentsRaw)
  ) {
    return null;
  }

  return {
    schemaVersion: CLINIC_STORE_VERSION,
    updatedAt: toSafeTimestamp(getOwn(raw, "updatedAt"), SEED_UPDATED_AT),
    liveQueue: normalizeLiveQueue(liveQueueRaw),
    compliance: normalizeCompliance(getOwn(raw, "compliance")),
    queueSchedule: normalizeQueueSchedule(getOwn(raw, "queueSchedule")),
    profile: normalizeProfile(profileRaw),
    slots: normalizeSlots(slotsRaw),
    procedures: normalizeProcedures(proceduresRaw),
    appointments: normalizeAppointments(appointmentsRaw),
    // Older persisted snapshots without the key merge safely into the seed.
    privateFeedbacks: normalizePrivateFeedbacks(getOwn(raw, "privateFeedbacks")),
    quickSendLog: normalizeQuickSendLog(quickSendLogRaw),
    smileGalleryEnabled:
      typeof galleryEnabledRaw === "boolean" ? galleryEnabledRaw : true,
    smileCases: normalizeSmileCases(getOwn(raw, "smileCases")),
  };
}

/** Parse serialized JSON text safely into a validated ClinicStoreState. */
export function parseClinicStoreJson(json: string | null): ClinicStoreState | null {
  if (!json || json.length > STORE_LIMITS.maxStoreJsonBytes) return null;
  try {
    const parsed: unknown = JSON.parse(json, (key, value) =>
      isDangerousKey(key) ? undefined : value,
    );
    return normalizeClinicStore(parsed);
  } catch {
    return null;
  }
}

/** Detect browser localStorage quota exhaustion errors across engines. */
function isQuotaExceededError(error: unknown): boolean {
  if (typeof DOMException !== "undefined" && error instanceof DOMException) {
    return (
      error.name === "QuotaExceededError" ||
      error.name === "NS_ERROR_DOM_QUOTA_REACHED" ||
      error.code === 22 ||
      error.code === 1014
    );
  }
  if (typeof error === "object" && error !== null) {
    const record = error as { name?: unknown; code?: unknown };
    return (
      record.name === "QuotaExceededError" ||
      record.name === "NS_ERROR_DOM_QUOTA_REACHED" ||
      record.code === 22 ||
      record.code === 1014
    );
  }
  return false;
}

/**
 * Default localStorage-backed adapter with cross-tab `storage` event sync and
 * graceful QuotaExceededError handling. Keep this contract so a Firebase or
 * Supabase adapter can drop in later.
 */
export function createLocalStorageAdapter(
  storageKey = CLINIC_STORE_STORAGE_KEY,
): ClinicStoreAdapter {
  return {
    load: () => {
      if (typeof window === "undefined") return null;
      try {
        return parseClinicStoreJson(window.localStorage.getItem(storageKey));
      } catch {
        return null;
      }
    },
    save: (state) => {
      if (typeof window === "undefined") {
        return { ok: true };
      }
      try {
        const serialized = JSON.stringify(state);
        if (serialized.length > STORE_LIMITS.maxStoreJsonBytes) {
          return {
            ok: false,
            reason: "too_large",
            message:
              "Browser storage is nearing its limit. Delete an uploaded Smile Gallery case or use an https:// image URL so changes persist across tabs.",
          };
        }
        window.localStorage.setItem(storageKey, serialized);
        return { ok: true };
      } catch (error) {
        if (isQuotaExceededError(error)) {
          return {
            ok: false,
            reason: "quota",
            message:
              "Browser storage quota reached (QuotaExceededError). Your latest change is shown for this session only — remove an older uploaded photo or paste an https:// URL to free space.",
          };
        }
        return {
          ok: false,
          reason: "unavailable",
          message:
            "Browser storage is currently unavailable (private mode or restricted permissions). Changes will remain active only in this tab.",
        };
      }
    },
    subscribe: (onChange) => {
      if (typeof window === "undefined") return () => {};
      const handleStorage = (event: StorageEvent) => {
        if (event.key !== storageKey) return;
        const next = parseClinicStoreJson(event.newValue);
        if (next) {
          onChange(next);
          return;
        }
        // Null or tampered/corrupted cross-tab writes safely fall back to defaults.
        onChange(cloneDefaultClinicStore());
      };
      window.addEventListener("storage", handleStorage);
      return () => {
        window.removeEventListener("storage", handleStorage);
      };
    },
  };
}
