"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  CheckCircle2,
  ClipboardCheck,
  Copy,
  History,
  RotateCcw,
  Send,
} from "lucide-react";
import {
  useEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { useClinicStore } from "@/components/ClinicStoreProvider";
import { useTheme } from "@/components/ThemeProvider";
import { EASE, INSTANT, SPRING } from "@/lib/motion";
import {
  CARE_PROCEDURES,
  CARE_TEMPLATES,
  formatIndianPhone10,
  generateClinicWhatsAppMessage,
  sanitizeIndianPhone,
  TEMPLATE_LABELS,
  buildWhatsAppUrl,
  POST_OP_GUIDES,
  type CareLanguage,
  type CareProcedureKey,
  type CareTemplateId,
  type QuickSendPrefill,
} from "@/lib/postOpGuides";
import { STORE_LIMITS } from "@/lib/clinicStore";
import {
  MAX_WHATSAPP_MESSAGE_LENGTH,
  isSafeWhatsAppUrl,
} from "@/lib/security";

/** Language segmented control options (compact codes per spatial UI rules). */
const LANG_OPTIONS: ReadonlyArray<{ code: CareLanguage; label: string }> = [
  { code: "en", label: "EN" },
  { code: "mr", label: "MR" },
  { code: "hi", label: "HI" },
];

/** Props for the Zero-API WhatsApp Quick Send console tab. */
export interface AdminQuickSendTabProps {
  /** One-tap prefill handed over from the Appointments Manager (or null). */
  prefill: QuickSendPrefill | null;
}

/**
 * Zero-API "WhatsApp Quick Send" Recall & Care Console: a receptionist
 * composer that pre-fills a warm, emoji-free, tri-lingual clinic message for
 * any of four templates, shows a live editable preview, opens `wa.me` in a
 * new tab, and logs the last 10 quick-sends to the shared clinic store.
 */
export function AdminQuickSendTab({ prefill }: AdminQuickSendTabProps) {
  const { isLight } = useTheme();
  const {
    profile,
    quickSendLog,
    addQuickSendLogEntry,
  } = useClinicStore();
  const reduced = useReducedMotion() === true;

  /**
   * The console mounts fresh on every admin tab switch, so a one-tap
   * prefill arrives as a prop before first render and is applied through
   * the state initializers below — no effect required.
   */
  const [patientName, setPatientName] = useState<string>(
    prefill?.patientName ?? "",
  );
  const [phoneRaw, setPhoneRaw] = useState<string>(prefill?.phone ?? "");
  const [language, setLanguage] = useState<CareLanguage>("en");
  const [template, setTemplate] = useState<CareTemplateId>(
    prefill?.template ?? "post_op",
  );
  const [procedure, setProcedure] = useState<CareProcedureKey>(
    prefill?.procedure ?? "extraction",
  );
  /**
   * Manual customization of the preview message. `null` means the live
   * template output is shown; any typed value overrides it until "Reset
   * Template" clears it back to `null`.
   */
  const [previewDraft, setPreviewDraft] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);

  /**
   * Hydration-safe origin: `window.location.origin` is read only after mount
   * (never at prerender time) so static builds stay deterministic.
   */
  const origin = useSyncExternalStore(
    subscribeNoop,
    getClientOrigin,
    getServerOrigin,
  );

  const phone10 = useMemo(() => sanitizeIndianPhone(phoneRaw), [phoneRaw]);

  const generated = useMemo(
    () =>
      generateClinicWhatsAppMessage({
        patientName,
        language,
        template,
        procedure,
        origin,
        clinicName: profile.clinicFullName,
        doctorName: profile.doctorName,
        timings: profile.timings,
        clinicPhone: profile.phoneDisplay,
      }),
    [
      patientName,
      language,
      template,
      procedure,
      origin,
      profile.clinicFullName,
      profile.doctorName,
      profile.timings,
      profile.phoneDisplay,
    ],
  );

  /**
   * The live template output is what the preview shows unless the
   * receptionist typed a manual draft; a draft overrides until "Reset
   * Template" (or any field change) clears it back to the live text.
   */
  const preview = previewDraft ?? generated;
  const dirty = previewDraft !== null;

  /** Copy state auto-clears after two seconds. */
  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const emeraldTextHex = isLight ? "#059669" : "#10B981";
  const roseHex = isLight ? "#E11D48" : "#FB7185";
  const inputStyle = {
    backgroundColor: "var(--surface-inset-bg)",
    borderTop: "1px solid var(--glass-1-spec)",
    boxShadow: "var(--surface-inset-shadow)",
    color: "var(--text-primary)",
  } as const;

  const canSend = Boolean(phone10) && preview.trim().length > 0;

  /** Any field change discards a manual draft and reverts to live text. */
  const handleFieldChange = () => {
    setPreviewDraft(null);
  };

  /** Reset Template restores the live generated message. */
  const handleResetTemplate = () => {
    setPreviewDraft(null);
  };

  const handleSend = () => {
    if (!phone10 || !canSend) return;
    const url = buildWhatsAppUrl(phone10, preview);
    if (!url || !isSafeWhatsAppUrl(url)) return;
    window.open(url, "_blank", "noopener,noreferrer");
    addQuickSendLogEntry({
      patientName: patientName.trim() || "Patient",
      phone10,
      template,
    });
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(preview);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Composer */}
      <div className="glass-1 flex flex-col gap-4 rounded-[22px] p-4 sm:p-5">
        <div className="flex flex-col gap-1">
          <h2
            className="text-[15px] font-bold tracking-[-0.01em]"
            style={{ color: "var(--text-primary)" }}
          >
            Recall & Care Composer
          </h2>
          <p className="text-xs leading-relaxed" style={{ color: "var(--text-tertiary)" }}>
            Pick a template, watch the live preview, tweak it if needed, then
            open WhatsApp for the patient. Zero API, zero cost.
          </p>
        </div>

        {/* Patient + Phone */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="qsend-name"
              className="text-xs font-semibold"
              style={{ color: "var(--text-secondary)" }}
            >
              Patient Name
            </label>
            <input
              id="qsend-name"
              type="text"
              maxLength={STORE_LIMITS.patientName}
              value={patientName}
              onChange={(event) => {
                setPatientName(event.target.value);
                handleFieldChange();
              }}
              placeholder="e.g. Rohan Kulkarni"
              className="spatial-focus min-h-11 w-full rounded-[14px] px-3.5 text-sm transition-shadow placeholder:opacity-55"
              style={inputStyle}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="qsend-phone"
              className="text-xs font-semibold"
              style={{ color: "var(--text-secondary)" }}
            >
              Mobile Number (10-digit)
            </label>
            <div className="flex items-center gap-2">
              <input
                id="qsend-phone"
                type="tel"
                inputMode="tel"
                maxLength={STORE_LIMITS.patientPhone}
                value={phoneRaw}
                onChange={(event) => {
                  setPhoneRaw(event.target.value);
                  handleFieldChange();
                }}
                placeholder="+91 98XXX XXXXX"
                className="spatial-focus min-h-11 min-w-0 flex-1 rounded-[14px] px-3.5 font-mono text-sm tabular-nums transition-shadow placeholder:font-sans placeholder:opacity-55"
                style={inputStyle}
              />
              {/* Live inline validation badge */}
              <span
                role="status"
                aria-live="polite"
                className="spatial-focus inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full px-3 font-mono text-[11px] font-bold tabular-nums"
                style={
                  phone10
                    ? {
                        backgroundColor: "var(--cat-rest-bg)",
                        color: emeraldTextHex,
                      }
                    : {
                        backgroundColor: "var(--surface-inset-bg)",
                        color: phoneRaw.trim() ? roseHex : "var(--text-tertiary)",
                      }
                }
              >
                {phone10 ? (
                  <>
                    <CheckCircle2
                      size={13}
                      strokeWidth={2.3}
                      aria-hidden="true"
                    />
                    <span className="hidden sm:inline">
                      {formatIndianPhone10(phone10)}
                    </span>
                    <span className="sm:hidden">+91 OK</span>
                  </>
                ) : (
                  <span>{phoneRaw.trim() ? "Invalid" : "+91"}</span>
                )}
              </span>
            </div>
          </div>
        </div>

        {/* Language + Template + Procedure */}
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <span
              className="text-xs font-semibold"
              style={{ color: "var(--text-secondary)" }}
            >
              Language
            </span>
            <div
              role="radiogroup"
              aria-label="Message language"
              className="grid grid-cols-3 gap-1 rounded-[14px] p-1"
              style={{ backgroundColor: "var(--surface-inset-bg)" }}
            >
              {LANG_OPTIONS.map((option) => {
                const active = language === option.code;
                return (
                  <button
                    key={option.code}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => {
                      setLanguage(option.code);
                      handleFieldChange();
                    }}
                    className="spatial-focus relative flex min-h-11 cursor-pointer items-center justify-center rounded-[10px] text-xs font-bold"
                    style={{
                      color: active ? "#FFFFFF" : "var(--text-secondary)",
                    }}
                  >
                    {active ? (
                      <motion.span
                        layoutId="qsend-lang-pill"
                        transition={reduced ? INSTANT : SPRING.pop}
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 rounded-[10px]"
                        style={{
                          background: "var(--grad-brand)",
                          boxShadow: "0 6px 16px -6px rgba(14, 165, 233, 0.5)",
                        }}
                      />
                    ) : null}
                    <span className="relative z-10">{option.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <span
              className="text-xs font-semibold"
              style={{ color: "var(--text-secondary)" }}
            >
              Template
            </span>
            <div className="grid grid-cols-2 gap-2">
              {CARE_TEMPLATES.map((item) => {
                const active = template === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setTemplate(item.id);
                      handleFieldChange();
                    }}
                    className="spatial-focus flex min-h-11 cursor-pointer flex-col items-start justify-center gap-0.5 rounded-[14px] px-3 py-2 text-left transition-colors"
                    style={{
                      backgroundColor: active
                        ? "var(--cat-rest-bg)"
                        : "var(--surface-inset-bg)",
                      borderTop: `1px solid ${
                        active ? "var(--glass-1-spec)" : "var(--surface-hairline)"
                      }`,
                    }}
                  >
                    <span
                      className="text-xs font-bold leading-tight"
                      style={{
                        color: active
                          ? emeraldTextHex
                          : "var(--text-primary)",
                      }}
                    >
                      {item.label}
                    </span>
                    <span
                      className="hidden text-[10px] font-medium leading-tight sm:block"
                      style={{ color: "var(--text-tertiary)" }}
                    >
                      {item.description}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Conditional Procedure Dropdown (Post-Op only) */}
        <AnimatePresence initial={false}>
          {template === "post_op" ? (
            <motion.div
              key="qsend-procedure"
              initial={reduced ? false : { opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? undefined : { opacity: 0, y: -6 }}
              transition={reduced ? INSTANT : { duration: 0.18, ease: EASE }}
              className="flex flex-col gap-1.5"
            >
              <label
                htmlFor="qsend-procedure"
                className="text-xs font-semibold"
                style={{ color: "var(--text-secondary)" }}
              >
                Procedure
              </label>
              <select
                id="qsend-procedure"
                value={procedure}
                onChange={(event) => {
                  setProcedure(event.target.value as CareProcedureKey);
                  handleFieldChange();
                }}
                className="spatial-focus min-h-11 w-full rounded-[14px] px-3.5 text-sm"
                style={inputStyle}
              >
                {CARE_PROCEDURES.map((key) => (
                  <option key={key} value={key}>
                    {POST_OP_GUIDES[key].title[language]}
                  </option>
                ))}
              </select>
            </motion.div>
          ) : null}
        </AnimatePresence>

        {/* Live Editable Message Preview */}
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold" style={{ color: "var(--text-secondary)" }}>
              Live Message Preview
            </span>
            <button
              type="button"
              onClick={handleResetTemplate}
              className="spatial-focus inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[11px] font-bold"
              style={{
                backgroundColor: "var(--surface-inset-bg)",
                borderTop: "1px solid var(--surface-hairline)",
                color: "var(--text-secondary)",
              }}
            >
              <RotateCcw
                size={12}
                strokeWidth={2.3}
                aria-hidden="true"
              />
              <span>Reset Template</span>
            </button>
          </div>
          <textarea
            id="qsend-preview"
            rows={8}
            maxLength={MAX_WHATSAPP_MESSAGE_LENGTH}
            lang={language}
            value={preview}
            onChange={(event) => {
              setPreviewDraft(event.target.value);
            }}
            aria-label="Editable WhatsApp message preview"
            className={`spatial-focus w-full resize-y rounded-[14px] p-3.5 text-xs leading-relaxed ${
              language === "en" ? "font-mono" : "font-devanagari"
            }`}
            style={{
              backgroundColor: "var(--surface-inset-bg)",
              borderTop: "1px solid var(--glass-1-spec)",
              boxShadow: "var(--surface-inset-shadow)",
              color: "var(--text-primary)",
            }}
          />
          {dirty ? (
            <p
              className="text-[11px] font-medium"
              style={{ color: emeraldTextHex }}
            >
              Customized. Use Reset Template to regenerate from fields.
            </p>
          ) : null}
        </div>

        {/* Actions */}
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end">
          <button
            type="button"
            onClick={handleCopy}
            className="spatial-focus inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full px-4 text-xs font-semibold sm:px-5"
            style={{
              backgroundColor: "var(--surface-inset-bg)",
              borderTop: "1px solid var(--surface-hairline)",
              color: copied ? emeraldTextHex : "var(--text-secondary)",
            }}
          >
            {copied ? (
              <CheckCircle2 size={14} strokeWidth={2.3} aria-hidden="true" />
            ) : (
              <Copy size={14} strokeWidth={2.2} aria-hidden="true" />
            )}
            <span>{copied ? "Copied" : "Copy Message"}</span>
          </button>
          <motion.button
            type="button"
            onClick={handleSend}
            disabled={!canSend}
            whileTap={reduced || !canSend ? undefined : { scale: 0.97 }}
            transition={SPRING.pop}
            className="cta-whatsapp spatial-focus inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full px-5 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-45 sm:w-auto sm:text-[13px]"
          >
            <Send size={14} strokeWidth={2.3} aria-hidden="true" />
            <span>Send on WhatsApp</span>
          </motion.button>
        </div>
      </div>

      {/* Recent Quick-Send Log */}
      <div className="glass-1 flex flex-col gap-3.5 rounded-[22px] p-4 sm:p-5">
        <div className="flex items-center gap-2">
          <History
            size={16}
            strokeWidth={2.2}
            style={{ color: "var(--accent-primary)" }}
            aria-hidden="true"
          />
          <h2
            className="text-[15px] font-bold tracking-[-0.01em]"
            style={{ color: "var(--text-primary)" }}
          >
            Recent Quick-Sends
          </h2>
          <span
            className="ml-auto rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.06em]"
            style={{
              backgroundColor: "var(--surface-inset-bg)",
              color: "var(--text-tertiary)",
            }}
          >
            Last {quickSendLog.length}/10
          </span>
        </div>

        {quickSendLog.length === 0 ? (
          <p
            className="text-xs leading-relaxed"
            style={{ color: "var(--text-tertiary)" }}
          >
            No quick-sends yet. Sent messages will appear here for the doctor
            to review receptionist follow-up activity.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {quickSendLog.map((entry) => (
              <li
                key={entry.id}
                className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-[14px] px-3.5 py-2.5"
                style={{
                  backgroundColor: "var(--surface-inset-bg)",
                  borderTop: "1px solid var(--surface-hairline)",
                }}
              >
                <span
                  className="inline-flex min-w-0 items-center gap-1.5 text-xs font-bold"
                  style={{ color: "var(--text-primary)" }}
                >
                  <ClipboardCheck
                    size={13}
                    strokeWidth={2.2}
                    style={{ color: emeraldTextHex }}
                    aria-hidden="true"
                  />
                  <span className="truncate">{entry.patientName}</span>
                </span>
                <span
                  className="font-mono text-[11px] tabular-nums"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {formatIndianPhone10(entry.phone10)}
                </span>
                <span
                  className="rounded-full px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.05em]"
                  style={{
                    backgroundColor: "var(--cat-diag-bg)",
                    color: "var(--cat-diag-text)",
                  }}
                >
                  {TEMPLATE_LABELS[entry.template as CareTemplateId] ?? entry.template}
                </span>
                <span
                  className="ml-auto font-mono text-[10px] tabular-nums"
                  style={{ color: "var(--text-tertiary)" }}
                >
                  {new Date(entry.createdAt).toLocaleString()}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

/* --- Hydration-safe origin helpers (SSR-safe: empty string at build) --- */

const subscribeNoop = () => () => {};
const getClientOrigin = () =>
  typeof window !== "undefined" ? window.location.origin : "";
const getServerOrigin = () => "";
