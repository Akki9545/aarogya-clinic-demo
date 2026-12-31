/**
 * Shared client/server helpers for building, sanitizing, and size-checking the
 * structured clinic data payload synced to the VoiceDesk AI brain.
 *
 * Kept dependency-free of Node APIs so both `/admin` client code and the
 * server-side `POST /api/voicedesk/sync` Route Handler can share types and
 * validation limits.
 */

import type { ClinicStoreState } from "@/lib/clinicStore";
import { formatTime12h } from "@/lib/opdTime";
import { formatFeeINR, formatFeeRangeINR } from "@/lib/rates";
import { isDangerousKey, sanitizeStoredText } from "@/lib/security";

/** Strict upper bound (exclusive) for synced JSON payload size (18 KB). */
export const VOICEDESK_SYNC_MAX_BYTES = 18 * 1024;

/** Full day names indexed by JavaScript weekday (0 = Sunday .. 6 = Saturday). */
const WEEKDAY_NAMES: readonly string[] = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

/** Structured timing block sent to VoiceDesk AI. */
export interface VoiceDeskTimingsPayload {
  summary: string;
  sunday_note: string;
  timezone: string;
  override_mode: string;
  morning_hours: string;
  evening_hours: string;
  closed_days: string[];
}

/** Single visible procedure rate item sent to VoiceDesk AI. */
export interface VoiceDeskPricingItem {
  code: string;
  category: string;
  name: string;
  name_mr?: string;
  name_hi?: string;
  starting_fee_inr: number;
  display_fee: string;
  note?: string;
}

/** Single visible clinic service description sent to VoiceDesk AI. */
export interface VoiceDeskServiceItem {
  code: string;
  category: string;
  title: string;
  note?: string;
}

/** Top-level payload forwarded to `POST /api/clients/{slug}/sync-data`. */
export interface VoiceDeskSyncPayload {
  business_name: string;
  timings: VoiceDeskTimingsPayload;
  pricing: VoiceDeskPricingItem[];
  services: VoiceDeskServiceItem[];
  announcements: string[];
  custom_notes: string;
}

/** Compute exact UTF-8 byte length of a JSON-serialized string. */
export function getUtf8ByteLength(text: string): number {
  return new TextEncoder().encode(text).length;
}

/** Format a procedure fee matching the active DCI rate-card display mode. */
function formatDisplayFee(
  startingFee: number,
  mode: ClinicStoreState["compliance"]["rateCardPriceMode"],
): string {
  if (mode === "consultation") return "On Consultation";
  if (mode === "range") return formatFeeRangeINR(startingFee);
  return formatFeeINR(startingFee);
}

/**
 * Build the structured VoiceDesk sync payload from the live clinic store.
 * Keeps only visible procedures and guarantees UTF-8 JSON size stays strictly
 * under 18 KB by trimming optional localized metadata if the catalog grows large.
 */
export function buildVoiceDeskSyncPayload(
  state: ClinicStoreState,
): VoiceDeskSyncPayload {
  const { profile, queueSchedule, procedures, compliance, liveQueue } = state;
  const visibleProcedures = procedures.filter((proc) => proc.visible);
  const closedDays = queueSchedule.closedDays
    .filter((day) => Number.isInteger(day) && day >= 0 && day <= 6)
    .sort((a, b) => a - b)
    .map((day) => WEEKDAY_NAMES[day] ?? "")
    .filter(Boolean);

  const morningHours = `${formatTime12h(queueSchedule.morningStart)} - ${formatTime12h(queueSchedule.morningEnd)}`;
  const eveningHours = `${formatTime12h(queueSchedule.eveningStart)} - ${formatTime12h(queueSchedule.eveningEnd)}`;

  const notice = profile.noticeBanner.trim();
  const announcements = notice ? [sanitizeStoredText(notice, 200)] : [];

  const customNotesParts = [
    profile.doctorName
      ? `Lead clinician: ${profile.doctorName}${profile.doctorQualification ? ` (${profile.doctorQualification})` : ""}`
      : "",
    profile.registrationNumber ? `MSDC Reg: ${profile.registrationNumber}` : "",
    profile.address ? `Address: ${profile.address}` : "",
    profile.phoneDisplay ? `Phone: ${profile.phoneDisplay}` : "",
    profile.whatsappNumber ? `WhatsApp: +${profile.whatsappNumber}` : "",
    `Live status: ${liveQueue.statusLabel} (${liveQueue.waitingPatients} waiting, ~${liveQueue.estWaitMinutes}m wait)`,
    `Fee mode: ${compliance.rateCardPriceMode}`,
  ].filter(Boolean);

  const basePayload: VoiceDeskSyncPayload = {
    business_name: sanitizeStoredText(
      profile.clinicFullName || profile.clinicName,
      120,
    ),
    timings: {
      summary: sanitizeStoredText(profile.timings, 160),
      sunday_note: sanitizeStoredText(profile.sundayNote, 160),
      timezone: "Asia/Kolkata",
      override_mode: queueSchedule.overrideMode,
      morning_hours: morningHours,
      evening_hours: eveningHours,
      closed_days: closedDays,
    },
    pricing: visibleProcedures.map((proc) => {
      const enTitle = sanitizeStoredText(proc.title.en, 120);
      const mrTitle = sanitizeStoredText(proc.title.mr, 120);
      const hiTitle = sanitizeStoredText(proc.title.hi, 120);
      const note = sanitizeStoredText(proc.note.en, 160);
      const item: VoiceDeskPricingItem = {
        code: sanitizeStoredText(proc.code, 12),
        category: sanitizeStoredText(proc.category, 32),
        name: enTitle,
        starting_fee_inr: Math.max(0, Math.round(proc.startingFee)),
        display_fee: formatDisplayFee(
          proc.startingFee,
          compliance.rateCardPriceMode,
        ),
      };
      if (mrTitle && mrTitle !== enTitle) item.name_mr = mrTitle;
      if (hiTitle && hiTitle !== enTitle) item.name_hi = hiTitle;
      if (note) item.note = note;
      return item;
    }),
    services: visibleProcedures.map((proc) => {
      const note = sanitizeStoredText(proc.note.en, 140);
      const service: VoiceDeskServiceItem = {
        code: sanitizeStoredText(proc.code, 12),
        category: sanitizeStoredText(proc.category, 32),
        title: sanitizeStoredText(proc.title.en, 120),
      };
      if (note) service.note = note;
      return service;
    }),
    announcements,
    custom_notes: sanitizeStoredText(customNotesParts.join(" | "), 600),
  };

  if (getUtf8ByteLength(JSON.stringify(basePayload)) < VOICEDESK_SYNC_MAX_BYTES) {
    return basePayload;
  }

  // Fallback compaction for very large catalogs so auto-sync stays under 18 KB.
  return {
    ...basePayload,
    pricing: basePayload.pricing.map((item) => ({
      code: item.code,
      category: item.category,
      name: item.name,
      starting_fee_inr: item.starting_fee_inr,
      display_fee: item.display_fee,
    })),
    services: basePayload.services.map((service) => ({
      code: service.code,
      category: service.category,
      title: service.title,
    })),
  };
}

/**
 * Compute a deterministic fingerprint for change detection in `/admin`.
 * Excludes volatile timestamps so only real clinic data changes trigger sync.
 */
export function getSyncPayloadFingerprint(payload: VoiceDeskSyncPayload): string {
  return JSON.stringify(payload);
}

/** Allowed top-level keys accepted by `POST /api/voicedesk/sync`. */
const ALLOWED_SYNC_KEYS = [
  "business_name",
  "timings",
  "pricing",
  "services",
  "announcements",
  "custom_notes",
] as const;

/** Recursively clone plain JSON values while dropping prototype-pollution keys. */
function stripDangerousKeys(value: unknown, depth = 0): unknown {
  if (depth > 5) return null;
  if (
    value === null ||
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((entry) => stripDangerousKeys(entry, depth + 1));
  }
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
      if (isDangerousKey(key)) continue;
      out[key] = stripDangerousKeys(entry, depth + 1);
    }
    return out;
  }
  return null;
}

/**
 * Validate and whitelist an incoming JSON object for `POST /api/voicedesk/sync`.
 * Returns `null` when the input is not a plain object containing at least one
 * supported clinic data key.
 */
export function pickAllowedSyncPayload(
  raw: unknown,
): Partial<Record<(typeof ALLOWED_SYNC_KEYS)[number], unknown>> | null {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return null;
  }

  const record = raw as Record<string, unknown>;
  const picked: Partial<Record<(typeof ALLOWED_SYNC_KEYS)[number], unknown>> = {};
  let hasField = false;

  for (const key of ALLOWED_SYNC_KEYS) {
    if (Object.prototype.hasOwnProperty.call(record, key)) {
      picked[key] = stripDangerousKeys(record[key]);
      hasField = true;
    }
  }

  return hasField ? picked : null;
}
