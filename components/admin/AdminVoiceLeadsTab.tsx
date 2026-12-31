"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  AudioLines,
  FlaskConical,
  Inbox,
  MessageCircle,
  Phone,
  RefreshCw,
  Trash2,
  type LucideIcon,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useClinicStore } from "@/components/ClinicStoreProvider";
import { useTheme } from "@/components/ThemeProvider";
import { EASE, INSTANT, SPRING } from "@/lib/motion";
import { buildSafeWhatsAppHref } from "@/lib/security";
import {
  buildVoiceLeadWhatsAppUrl,
  type VoiceLeadLanguage,
  type VoiceLeadRecord,
  type VoiceLeadStatus,
} from "@/lib/voiceLeads";

/** Status option order for the per-lead workflow selector. */
const STATUS_OPTIONS: ReadonlyArray<{
  value: VoiceLeadStatus;
  label: string;
}> = [
  { value: "new", label: "New" },
  { value: "contacted", label: "Contacted" },
  { value: "converted", label: "Converted" },
];

/** Compact language pill metadata (HI / MR / EN, matching site language codes). */
const LANG_PILL: Record<VoiceLeadLanguage, { code: string; native: string }> = {
  hi: { code: "HI", native: "हिंदी" },
  mr: { code: "MR", native: "मराठी" },
  en: { code: "EN", native: "English" },
};

/** Which summary cards to render in the compact row. */
const SUMMARY_CARDS: ReadonlyArray<{
  key: "total" | "new" | "converted";
  label: string;
  icon: LucideIcon;
  bgVar: string;
  textVar: string;
}> = [
  {
    key: "total",
    label: "Total Voice Leads",
    icon: Inbox,
    bgVar: "var(--cat-diag-bg)",
    textVar: "var(--cat-diag-text)",
  },
  {
    key: "new",
    label: "New",
    icon: AudioLines,
    bgVar: "var(--cat-imp-bg)",
    textVar: "var(--cat-imp-text)",
  },
  {
    key: "converted",
    label: "Converted",
    icon: MessageCircle,
    bgVar: "var(--cat-rest-bg)",
    textVar: "var(--cat-rest-text)",
  },
];

/**
 * The tab is self-contained: it fetches on mount and re-fetches after any
 * in-tab mutation (status change, delete) or the Refresh button. No props
 * are required from the Admin Console.
 */

/**
 * Admin "AI Voice Leads" console: fetches webhook leads from
 * `/api/voice-lead`, shows compact summary cards, lead cards with a
 * workflow status selector, a 1-click WhatsApp follow-up deep link
 * (in the patient's own language when possible), a refresh button,
 * and delete for test rows. Styling mirrors the existing admin tabs.
 */
export function AdminVoiceLeadsTab() {
  const { isLight } = useTheme();
  const { profile } = useClinicStore();
  const reduced = useReducedMotion() === true;

  const [leads, setLeads] = useState<VoiceLeadRecord[]>([]);
  const [counts, setCounts] = useState({
    total: 0,
    new: 0,
    contacted: 0,
    converted: 0,
  });
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const requestSeq = useRef(0);

  /** Bumped by the Refresh button or after in-tab mutations to re-fetch. */
  const [refreshNonce, setRefreshNonce] = useState(0);
  const refetch = useCallback(() => setRefreshNonce((nonce) => nonce + 1), []);

  /**
   * Load on mount (spinner covered by the initial `loading: true` seed) and
   * on every refresh signal from the parent or the in-tab Refresh button.
   * State writes happen only in fetch callbacks, per the effect rules.
   */
  useEffect(() => {
    requestSeq.current += 1;
    const seq = requestSeq.current;
    let cancelled = false;

    fetch("/api/voice-lead", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const payload = (await response.json()) as {
          leads: VoiceLeadRecord[];
          counts: {
            total: number;
            new: number;
            contacted: number;
            converted: number;
          };
        };
        if (cancelled || seq !== requestSeq.current) return;
        setLeads(payload.leads);
        setCounts(payload.counts);
        setFetchError(null);
      })
      .catch(() => {
        if (cancelled || seq !== requestSeq.current) return;
        setLeads([]);
        setCounts({ total: 0, new: 0, contacted: 0, converted: 0 });
        setFetchError(
          "Could not reach the voice-lead API. Is the dev server running?",
        );
      })
      .finally(() => {
        if (!cancelled && seq === requestSeq.current) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [refreshNonce]);

  /** Update a lead's workflow status via PATCH. */
  const updateStatus = useCallback(
    async (leadId: string, status: VoiceLeadStatus) => {
      if (leadId === "") return;
      setBusyId(leadId);
      try {
        const response = await fetch("/api/voice-lead", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lead_id: leadId, status }),
        });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        setLeads((prev) =>
          prev.map((lead) =>
            lead.lead_id === leadId ? { ...lead, status } : lead,
          ),
        );
        // Re-fetch to keep status counts in sync with the server.
        refetch();
      } catch {
        // Surface the failure silently; the next refresh will recover.
      } finally {
        setBusyId((prev) => (prev === leadId ? null : prev));
      }
    },
    [refetch],
  );

  /** Delete a lead (primarily for `is_test` rows) via DELETE. */
  const deleteLead = useCallback(
    async (leadId: string) => {
      setBusyId(leadId);
      setDeleteConfirmId(null);
      try {
        const response = await fetch(
          `/api/voice-lead?id=${encodeURIComponent(leadId)}`,
          { method: "DELETE" },
        );
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        refetch();
      } catch {
        // Recover on next refresh.
      } finally {
        setBusyId((prev) => (prev === leadId ? null : prev));
      }
    },
    [refetch],
  );

  /**
   * 1-click WhatsApp follow-up: use the lead's own phone when present,
   * otherwise fall back to the clinic's WhatsApp line so the receptionist
   * can still log the outreach. Message is prefilled in the lead's language.
   */
  const whatsappHrefFor = useCallback(
    (lead: VoiceLeadRecord): string => {
      const direct = buildVoiceLeadWhatsAppUrl(
        lead,
        profile.clinicName,
      );
      if (direct !== "") return direct;
      const patientName = lead.name.trim() || "patient";
      const fallbackText = `Hello ${patientName}, this is ${profile.clinicName}. Your voice-lead note was recorded — please call us on our clinic line to confirm your appointment.`;
      return buildSafeWhatsAppHref(
        "",
        profile.whatsappNumber,
        fallbackText,
      );
    },
    [profile.clinicName, profile.whatsappNumber],
  );

  /** Local timestamp display for a lead's created_at ISO string. */
  const formatTimestamp = useCallback((iso: string): string => {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return iso;
    return date.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }, []);

  const emeraldTextHex = isLight ? "#059669" : "#10B981";

  return (
    <div className="flex flex-col gap-5">
      {/* Section header + refresh */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl"
            style={{
              backgroundColor: "var(--cat-diag-bg)",
              color: "var(--cat-diag-text)",
            }}
            aria-hidden="true"
          >
            <AudioLines size={19} strokeWidth={2.1} />
          </span>
          <div>
            <h2
              className="text-[16px] font-bold tracking-[-0.01em]"
              style={{ color: "var(--text-primary)" }}
            >
              AI Voice Leads
            </h2>
            <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
              Leads captured by the local AI voice agent via webhook.
            </p>
          </div>
        </div>

        <motion.button
          type="button"
          onClick={refetch}
          whileTap={reduced ? undefined : { scale: 0.96 }}
          transition={SPRING.pop}
          className="spatial-focus inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full px-4 text-xs font-bold"
          style={{
            backgroundColor: "var(--surface-inset-bg)",
            borderTop: "1px solid var(--surface-hairline)",
            color: "var(--text-secondary)",
          }}
        >
          <RefreshCw
            size={14}
            strokeWidth={2.2}
            className={loading ? "animate-spin" : ""}
            aria-hidden="true"
          />
          <span>Refresh</span>
        </motion.button>
      </div>

      {/* Compact summary row */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        {SUMMARY_CARDS.map((card) => {
          const CardIcon = card.icon;
          const value =
            card.key === "total"
              ? counts.total
              : card.key === "new"
                ? counts.new
                : counts.converted;
          return (
            <article
              key={card.key}
              className="glass-1 flex min-w-0 flex-col justify-between gap-2.5 rounded-[18px] p-3.5 sm:p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className="text-[11px] font-semibold sm:text-xs"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {card.label}
                </span>
                <span
                  className="grid h-7 w-7 shrink-0 place-items-center rounded-lg sm:h-8 sm:w-8"
                  style={{
                    backgroundColor: card.bgVar,
                    color: card.textVar,
                  }}
                  aria-hidden="true"
                >
                  <CardIcon size={14} strokeWidth={2.1} />
                </span>
              </div>
              <p
                className="font-mono text-2xl font-bold leading-none tabular-nums sm:text-[26px]"
                style={{ color: "var(--text-primary)" }}
              >
                {value}
              </p>
            </article>
          );
        })}
      </div>

      {/* Error / loading / empty / list states */}
      {fetchError !== null ? (
        <div
          className="rounded-[18px] p-5 text-center text-sm"
          style={{
            backgroundColor: "var(--surface-inset-bg)",
            color: "var(--text-secondary)",
          }}
        >
          {fetchError}
        </div>
      ) : loading && leads.length === 0 ? (
        <div
          className="flex min-h-[160px] flex-col items-center justify-center gap-3 rounded-[18px]"
          style={{ backgroundColor: "var(--surface-inset-bg)" }}
          aria-busy="true"
        >
          <div
            className="h-9 w-9 animate-pulse rounded-full"
            style={{ backgroundColor: "var(--pill-track-bg)" }}
            aria-hidden="true"
          />
          <p
            className="font-mono text-[11px] font-semibold uppercase tracking-[0.1em]"
            style={{ color: "var(--text-tertiary)" }}
          >
            Loading Voice Leads
          </p>
        </div>
      ) : leads.length === 0 ? (
        <div
          className="flex flex-col items-center gap-2.5 rounded-[18px] p-6 text-center sm:p-8"
          style={{
            backgroundColor: "var(--surface-inset-bg)",
            borderTop: "1px solid var(--surface-hairline)",
          }}
        >
          <span
            className="grid h-11 w-11 place-items-center rounded-full"
            style={{
              backgroundColor: "var(--cat-diag-bg)",
              color: "var(--cat-diag-text)",
            }}
            aria-hidden="true"
          >
            <Inbox size={19} strokeWidth={2} />
          </span>
          <p
            className="text-[13px] font-semibold"
            style={{ color: "var(--text-primary)" }}
          >
            No voice leads yet
          </p>
          <p className="max-w-[380px] text-xs leading-relaxed" style={{ color: "var(--text-tertiary)" }}>
            Start your local voice agent and let it complete a call — new
            leads will appear here within seconds. Test leads are flagged
            and can be deleted.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <AnimatePresence mode="popLayout" initial={false}>
            {leads.map((lead) => {
              const lang = LANG_PILL[lead.language] ?? LANG_PILL.en;
              const waHref = whatsappHrefFor(lead);
              const hasDirectPhone = lead.phone.length === 10;
              const isBusy = busyId === lead.lead_id;
              const isDevanagari = lead.language !== "en";
              return (
                <motion.article
                  key={lead.lead_id}
                  layout
                  initial={reduced ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={
                    reduced
                      ? undefined
                      : { opacity: 0, scale: 0.97, transition: INSTANT }
                  }
                  transition={reduced ? INSTANT : { duration: 0.2, ease: EASE }}
                  className="glass-1 flex flex-col gap-3 rounded-[18px] p-4"
                  style={{
                    borderTop: "1px solid var(--surface-hairline)",
                  }}
                >
                  {/* Header row: name + pills + timestamp */}
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className="text-[14px] font-bold"
                      style={{ color: "var(--text-primary)" }}
                    >
                      {lead.name.trim() !== "" ? lead.name : "Patient"}
                    </span>

                    <span
                      className="inline-flex items-center rounded-full px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.05em]"
                      style={{
                        backgroundColor: "var(--cat-diag-bg)",
                        color: "var(--cat-diag-text)",
                      }}
                      title={lang.native}
                    >
                      {lang.code}
                    </span>

                    {lead.is_test ? (
                      <span
                        className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.05em]"
                        style={{
                          backgroundColor: isLight
                            ? "rgba(245, 158, 11, 0.18)"
                            : "rgba(245, 158, 11, 0.2)",
                          color: isLight ? "#B45309" : "#FBBF24",
                        }}
                      >
                        <FlaskConical
                          size={10}
                          strokeWidth={2.4}
                          aria-hidden="true"
                        />
                        <span>Test</span>
                      </span>
                    ) : null}

                    <span
                      className="ml-auto font-mono text-[10px] tabular-nums"
                      style={{ color: "var(--text-tertiary)" }}
                    >
                      {formatTimestamp(lead.created_at)}
                    </span>
                  </div>

                  {/* Detail grid: phone, requirement, slot, notes */}
                  <div className="grid grid-cols-1 gap-x-4 gap-y-2 sm:grid-cols-2">
                    <div className="flex items-center gap-1.5">
                      <Phone
                        size={13}
                        strokeWidth={2.1}
                        style={{ color: "var(--text-tertiary)" }}
                        aria-hidden="true"
                      />
                      <span
                        className="font-mono text-[12px] tabular-nums"
                        style={{
                          color: hasDirectPhone
                            ? emeraldTextHex
                            : "var(--text-tertiary)",
                        }}
                      >
                        {hasDirectPhone ? `+91 ${lead.phone}` : "No phone captured"}
                      </span>
                    </div>

                    <div>
                      <p
                        className="font-mono text-[10px] font-bold uppercase tracking-[0.1em]"
                        style={{ color: "var(--text-tertiary)" }}
                      >
                        Preferred Slot
                      </p>
                      <p
                        className="text-[13px] font-semibold leading-tight"
                        style={{ color: "var(--text-primary)" }}
                      >
                        {lead.preferred_slot.trim() !== "" ? lead.preferred_slot : "Not specified"}
                      </p>
                    </div>

                    <div className="sm:col-span-2">
                      <p
                        className="font-mono text-[10px] font-bold uppercase tracking-[0.1em]"
                        style={{ color: "var(--text-tertiary)" }}
                      >
                        Requirement
                      </p>
                      <p
                        lang={lead.language}
                        className={`text-[13px] leading-relaxed ${
                          isDevanagari ? "font-devanagari" : ""
                        }`}
                        style={{ color: "var(--text-primary)" }}
                      >
                        {lead.requirement.trim() !== "" ? lead.requirement : "—"}
                      </p>
                    </div>

                    {lead.notes.trim() !== "" ? (
                      <div className="sm:col-span-2">
                        <p
                          className="font-mono text-[10px] font-bold uppercase tracking-[0.1em]"
                          style={{ color: "var(--text-tertiary)" }}
                        >
                          Notes
                        </p>
                        <p
                          lang={lead.language}
                          className={`text-xs leading-relaxed ${
                            isDevanagari ? "font-devanagari" : ""
                          }`}
                          style={{ color: "var(--text-secondary)" }}
                        >
                          {lead.notes}
                        </p>
                      </div>
                    ) : null}
                  </div>

                  {/* Action row: status selector + WhatsApp + delete */}
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <div
                      role="radiogroup"
                      aria-label={`Workflow status for ${lead.name || "this lead"}`}
                      className="flex items-center gap-1 rounded-full p-1"
                      style={{ backgroundColor: "var(--surface-inset-bg)" }}
                    >
                      {STATUS_OPTIONS.map((option) => {
                        const active = lead.status === option.value;
                        return (
                          <button
                            key={option.value}
                            type="button"
                            role="radio"
                            aria-checked={active}
                            disabled={isBusy}
                            onClick={() => void updateStatus(lead.lead_id, option.value)}
                            className="spatial-focus relative min-h-11 cursor-pointer rounded-full px-3 text-[11px] font-bold transition-colors disabled:cursor-wait sm:min-h-9"
                            style={{
                              backgroundColor: active
                                ? "var(--grad-brand)"
                                : "transparent",
                              color: active
                                ? "#FFFFFF"
                                : "var(--text-secondary)",
                            }}
                          >
                            {option.label}
                          </button>
                        );
                      })}
                    </div>

                    <motion.a
                      href={waHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      whileTap={reduced ? undefined : { scale: 0.97 }}
                      transition={SPRING.pop}
                      className="spatial-focus inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-[11px] font-bold text-white sm:min-h-9"
                      style={{
                        background: "var(--grad-emerald)",
                        boxShadow: "0 8px 20px -8px rgba(16, 185, 129, 0.5)",
                      }}
                    >
                      <MessageCircle
                        size={13}
                        strokeWidth={2.2}
                        aria-hidden="true"
                      />
                      <span>WhatsApp Follow-up</span>
                      {!hasDirectPhone ? (
                        <span className="font-mono text-[9px] opacity-80">(clinic line)</span>
                      ) : null}
                    </motion.a>

                    {/* Delete (primary for test rows) */}
                    {deleteConfirmId === lead.lead_id ? (
                      <div className="ml-auto flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void deleteLead(lead.lead_id)}
                          disabled={isBusy}
                          className="spatial-focus inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[11px] font-bold text-white disabled:cursor-wait sm:min-h-9"
                          style={{
                            background: "linear-gradient(135deg, #F43F5E 0%, #E11D48 100%)",
                          }}
                        >
                          <Trash2 size={13} strokeWidth={2.1} aria-hidden="true" />
                          <span>Confirm</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteConfirmId(null)}
                          className="spatial-focus inline-flex min-h-11 cursor-pointer items-center rounded-full px-3 text-[11px] font-semibold sm:min-h-9"
                          style={{
                            backgroundColor: "var(--surface-inset-bg)",
                            color: "var(--text-secondary)",
                          }}
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <div className="ml-auto">
                        <button
                          type="button"
                          onClick={() => setDeleteConfirmId(lead.lead_id)}
                          aria-label={`Delete voice lead ${lead.name || lead.lead_id}`}
                          className="spatial-focus inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full transition-colors hover:bg-rose-500/15 sm:h-9 sm:w-9"
                          style={{
                            color: isLight ? "#E11D48" : "#FB7185",
                          }}
                        >
                          <Trash2 size={15} strokeWidth={2} aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </div>
                </motion.article>
              );
            })}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}
