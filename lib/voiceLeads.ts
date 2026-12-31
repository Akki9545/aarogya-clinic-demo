/**
 * Shared types and helpers for AI Voice Agent leads.
 *
 * The voice agent (default: http://127.0.0.1:8000) pushes standardized
 * webhook payloads to `/api/voice-lead`; the Admin Console's "AI Voice
 * Leads" tab reads them back from `data/voice-leads.json` and offers
 * 1-click WhatsApp follow-ups in the patient's own language.
 *
 * Kept dependency-free so both the Route Handler and client components
 * can import it without circular dependencies.
 */

/** Lead workflow status. */
export type VoiceLeadStatus = "new" | "contacted" | "converted";

/** Voice lead languages mirrored from the care-guide tri-lingual system. */
export type VoiceLeadLanguage = "en" | "mr" | "hi";

/** Persisted lead record stored in `data/voice-leads.json`. */
export interface VoiceLeadRecord {
  /** Deduplication key supplied by the voice agent (retry-safe). */
  lead_id: string;
  /** Original call id from the voice agent, when available. */
  call_id?: string;
  /** Niche (e.g. "dental"). */
  niche?: string;
  /** Business name echoed back by the voice agent. */
  business_name?: string;
  /** Language the patient spoke on the call ("en" | "mr" | "hi"). */
  language: VoiceLeadLanguage;
  /** Patient name (may be blank when the agent could not confirm it). */
  name: string;
  /** 10-digit Indian mobile used for WhatsApp follow-up (empty if unknown). */
  phone: string;
  /** What the patient asked for, in their own words. */
  requirement: string;
  /** Preferred visit slot, e.g. "Tomorrow, 4:30 PM". */
  preferred_slot: string;
  /** Free-form notes captured during the call. */
  notes: string;
  /** ISO timestamp of when the lead was created by the agent. */
  created_at: string;
  /** Where the call originated (e.g. "voice", "test"). */
  source: string;
  /** True when this is a synthetic test lead from the agent. */
  is_test: boolean;
  /** Admin-tracked workflow status; webhooks always force "new". */
  status: VoiceLeadStatus;
}

/** Response shape of `GET /api/voice-lead`. */
export interface VoiceLeadsPayload {
  leads: VoiceLeadRecord[];
  counts: {
    total: number;
    new: number;
    contacted: number;
    converted: number;
  };
}

/** Validates and maps a raw incoming webhook payload to a safe record. */
export function normalizeVoiceLeadInput(
  raw: Record<string, unknown>,
  fallbackCreatedAt: string,
): VoiceLeadRecord | null {
  if (typeof raw.lead_id !== "string" || raw.lead_id.trim() === "") {
    return null;
  }

  const text = (value: unknown, maxLength: number): string => {
    if (typeof value !== "string") return "";
    // Strip HTML/control chars so stored notes stay XSS-free and compact.
    const cleaned = value.replace(/<[^>]*>/g, " ").replace(
      /[\u0000-\u001F\u007F]/g,
      " ",
    );
    return cleaned.length > maxLength ? cleaned.slice(0, maxLength) : cleaned;
  };

  const language: VoiceLeadLanguage =
    raw.language === "en" || raw.language === "mr" || raw.language === "hi"
      ? raw.language
      : "en";

  return {
    lead_id: text(raw.lead_id, 64).trim(),
    call_id: text(raw.call_id, 64).trim() || undefined,
    niche: text(raw.niche, 40).trim() || undefined,
    business_name: text(raw.business_name, 80).trim() || undefined,
    language,
    name: text(raw.name, 60).trim(),
    phone: text(raw.phone, 15).replace(/\D/g, "").slice(-10),
    requirement: text(raw.requirement, 200).trim(),
    preferred_slot: text(raw.preferred_slot, 80).trim(),
    notes: text(raw.notes, 500).trim(),
    created_at:
      typeof raw.created_at === "string" && raw.created_at.trim() !== ""
        ? text(raw.created_at, 40).trim()
        : fallbackCreatedAt,
    source: text(raw.source, 40).trim() || "voice",
    is_test: raw.is_test === true,
    status: "new",
  };
}

/**
 * Build the 1-click WhatsApp follow-up link for a voice lead.
 * Returns "" when the lead has no reachable 10-digit phone; the Admin
 * tab then falls back to the clinic's own WhatsApp line.
 */
export function buildVoiceLeadWhatsAppUrl(
  lead: VoiceLeadRecord,
  clinicName: string,
): string {
  const phone10 = lead.phone.replace(/\D/g, "");
  if (phone10.length !== 10) return "";

  const slotLine = lead.preferred_slot.trim()
    ? ` You asked for ${lead.preferred_slot.trim()} — we will confirm availability.`
    : "";
  const requirementLine = lead.requirement.trim()
    ? ` We noted: ${lead.requirement.trim()}.`
    : "";

  const messages: Record<VoiceLeadLanguage, string> = {
    mr: `नमस्कार ${lead.name.trim() || "ग्राहक"}, ${clinicName} येथे. आपली कॉल आम्हाला मिळाली —${requirementLine}${slotLine} कृपया आपल्या सुविधेनुसार कालावधी नोंद करा. आभार.`,
    hi: `नमस्ते ${lead.name.trim() || "मरीज़"}, यह ${clinicName} है. आपका कॉल मिला —${requirementLine}${slotLine} कृपया अपनी सुविधा अनुसार समय की पक्की करें. धन्यवाद.`,
    en: `Hello ${lead.name.trim() || "there"}, this is ${clinicName}. We received your call —${requirementLine}${slotLine} Please confirm your preferred time with us. Thank you.`,
  };

  const message =
    messages[lead.language] ?? messages.en;
  return `https://wa.me/91${phone10}?text=${encodeURIComponent(message)}`;
}
