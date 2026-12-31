"use client";

import {
  AnimatePresence,
  motion,
  useReducedMotion,
} from "framer-motion";
import {
  CalendarCheck,
  HeartPulse,
  Info,
  Languages,
  Phone,
  ShieldAlert,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { BrandMark } from "@/components/BrandMark";
import { useClinicStore } from "@/components/ClinicStoreProvider";
import { useTheme } from "@/components/ThemeProvider";
import { VoiceAgentWidget } from "@/components/VoiceAgentWidget";
import { buildTelHref } from "@/lib/clinicStore";
import { EASE, INSTANT, SPRING } from "@/lib/motion";
import {
  CARE_CARD_HEADINGS,
  CARE_PROCEDURES,
  CARE_UI_COPY,
  isValidCareLanguage,
  isValidCareProcedureKey,
  POST_OP_GUIDES,
  type CareLanguage,
  type CareProcedureKey,
} from "@/lib/postOpGuides";

/** Language segmented control options with native display labels. */
const LANG_SWITCHER: ReadonlyArray<{ code: CareLanguage; label: string }> = [
  { code: "en", label: "English" },
  { code: "mr", label: "मराठी" },
  { code: "hi", label: "हिंदी" },
];

/**
 * Props for the tri-lingual Post-Op Care Guide body (rendered inside a
 * Suspense boundary so static/production builds pass with zero errors).
 */
interface CareGuideBodyProps {
  /** Live clinic name displayed in the guide header. */
  clinicName: string;
  /** Live doctor name displayed in the guide header. */
  doctorName: string;
  /** Safe `tel:` href for the emergency call bar. */
  phoneHref: string;
  /** Live clinic display phone number for the emergency call bar. */
  phoneDisplay: string;
  /** Live clinic timings line shown on the care page. */
  timings: string;
}

/**
 * Interactive tri-lingual post-operative care guide. Reads the current
 * `?procedure=` and `?lang=` query params safely (wrapped in `<Suspense>`
 * so static/production builds pass with zero errors), lets patients switch
 * language and procedure, and renders structured Do's, Don'ts, and
 * "When to Call Immediately" cards with a sticky bottom emergency bar.
 */
function CareGuideBody({
  clinicName,
  doctorName,
  phoneHref,
  phoneDisplay,
  timings,
}: CareGuideBodyProps) {
  const searchParams = useSearchParams();
  const reduced = useReducedMotion() === true;
  const { isLight } = useTheme();

  const rawProcedure = searchParams.get("procedure");
  const rawLang = searchParams.get("lang");
  const initialProcedure = isValidCareProcedureKey(rawProcedure)
    ? rawProcedure
    : "extraction";
  const initialLang = isValidCareLanguage(rawLang) ? rawLang : "en";

  const [procedure, setProcedure] = useState<CareProcedureKey>(initialProcedure);
  const [lang, setLang] = useState<CareLanguage>(initialLang ?? "en");

  const guide = POST_OP_GUIDES[procedure];
  const headings = CARE_CARD_HEADINGS;
  const ui = CARE_UI_COPY;

  const emeraldHex = isLight ? "#059669" : "#10B981";
  const roseHex = isLight ? "#E11D48" : "#FB7185";
  const cyanHex = isLight ? "#0284C7" : "#38BDF8";

  const cardStyle = {
    backgroundColor: "var(--surface-inset-bg)",
    borderTop: "1px solid var(--surface-hairline)",
    boxShadow: "var(--surface-inset-shadow)",
  };

  const guideCards: ReadonlyArray<{
    key: string;
    icon: LucideIcon;
    heading: string;
    items: string[];
    accent: string;
    accentBg: string;
  }> = [
    {
      key: "dos",
      icon: Info,
      heading: headings.dos[lang],
      items: guide.dos[lang],
      accent: emeraldHex,
      accentBg: "var(--cat-rest-bg)",
    },
    {
      key: "donts",
      icon: XCircle,
      heading: headings.donts[lang],
      items: guide.donts[lang],
      accent: roseHex,
      accentBg: "rgba(244, 63, 94, 0.14)",
    },
    {
      key: "urgent",
      icon: ShieldAlert,
      heading: headings.urgent[lang],
      items: guide.urgentSigns[lang],
      accent: cyanHex,
      accentBg: "var(--cat-diag-bg)",
    },
  ];

  return (
    <div className="relative flex flex-col gap-5 pb-32 sm:gap-6">
      {/* Language switcher */}
      <div
        role="radiogroup"
        aria-label="Guide language"
        className="glass-1 flex items-center justify-between gap-2 rounded-[18px] p-2 sm:rounded-full sm:px-3"
      >
        <span
          className="hidden shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.08em] sm:inline-flex"
          style={{
            backgroundColor: "var(--surface-inset-bg)",
            color: "var(--text-tertiary)",
          }}
        >
          <Languages size={13} strokeWidth={2.2} aria-hidden="true" />
          {lang === "en" ? "English" : lang === "mr" ? "मराठी" : "हिंदी"}
        </span>
        <div
          className="grid flex-1 grid-cols-3 gap-1"
        >
          {LANG_SWITCHER.map((option) => {
            const active = lang === option.code;
            return (
              <button
                key={option.code}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setLang(option.code)}
                className={`spatial-focus relative flex min-h-11 min-w-0 cursor-pointer items-center justify-center rounded-full px-2 text-xs font-semibold transition-colors sm:px-3 sm:text-[13px] ${
                  option.code !== "en" ? "font-devanagari" : ""
                }`}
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
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Procedure pill tabs */}
      <div className="glass-1 flex flex-col gap-3 rounded-[18px] p-3 sm:p-4">
        <p
          className="font-mono text-[10px] font-bold uppercase tracking-[0.14em]"
          style={{ color: "var(--text-tertiary)" }}
        >
          Select Procedure
        </p>
        <div
          role="tablist"
          aria-label="Post-op procedure"
          className="flex flex-wrap gap-1.5"
        >
          {CARE_PROCEDURES.map((key) => {
            const active = procedure === key;
            return (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setProcedure(key)}
                className="spatial-focus relative flex min-h-11 cursor-pointer items-center justify-center rounded-full px-3.5 py-2 text-xs font-semibold transition-colors sm:text-[13px]"
                style={{
                  backgroundColor: "var(--surface-inset-bg)",
                }}
              >
                {active ? (
                  <motion.span
                    layoutId="care-procedure-pill"
                    transition={reduced ? INSTANT : SPRING.pop}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-full"
                    style={{
                      background: "var(--grad-brand)",
                      boxShadow: "0 8px 20px -8px rgba(14, 165, 233, 0.52)",
                    }}
                  />
                ) : null}
                <span
                  className="relative z-10 whitespace-nowrap"
                  style={{
                    color: active ? "#FFFFFF" : "var(--text-secondary)",
                  }}
                >
                  {POST_OP_GUIDES[key].title[lang]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Procedure header card */}
      <div className="glass-1 flex flex-col gap-3 rounded-[18px] p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full"
            style={{
              backgroundColor: "var(--cat-rest-bg)",
              color: emeraldHex,
            }}
            aria-hidden="true"
          >
            <HeartPulse size={17} strokeWidth={2.2} />
          </span>
          <div className="flex min-w-0 flex-col gap-0.5">
            <h2
              className={`text-[18px] font-bold tracking-[-0.02em] sm:text-[22px] ${
                lang !== "en" ? "font-devanagari" : ""
              }`}
              style={{ color: "var(--text-primary)" }}
            >
              {guide.title[lang]}
            </h2>
            <p
              className={`text-xs leading-relaxed sm:text-[13px] ${
                lang !== "en" ? "font-devanagari" : ""
              }`}
              style={{ color: "var(--text-secondary)" }}
            >
              {guide.recoveryWindow[lang]}
            </p>
          </div>
        </div>
        <div
          className="grid grid-cols-1 gap-3 rounded-[14px] p-3 sm:grid-cols-2"
          style={cardStyle}
        >
          <div className="min-w-0">
            <p
              className="font-mono text-[10px] font-bold uppercase tracking-[0.1em]"
              style={{ color: "var(--text-tertiary)" }}
            >
              {ui.yourClinic[lang]}
            </p>
            <p
              className="mt-0.5 break-words text-xs font-semibold leading-relaxed sm:text-[13px]"
              style={{ color: "var(--text-primary)" }}
            >
              {clinicName}
            </p>
          </div>
          <div className="min-w-0">
            <p
              className="font-mono text-[10px] font-bold uppercase tracking-[0.1em]"
              style={{ color: "var(--text-tertiary)" }}
            >
              {ui.doctor[lang]}
            </p>
            <p
              className="mt-0.5 break-words text-xs font-semibold leading-relaxed sm:text-[13px]"
              style={{ color: "var(--text-primary)" }}
            >
              {doctorName}
            </p>
          </div>
          <div className="min-w-0">
            <p
              className="font-mono text-[10px] font-bold uppercase tracking-[0.1em]"
              style={{ color: "var(--text-tertiary)" }}
            >
              {ui.timings[lang]}
            </p>
            <p
              className="mt-0.5 break-words text-xs font-semibold leading-relaxed sm:text-[13px]"
              style={{ color: "var(--text-primary)" }}
            >
              {timings}
            </p>
          </div>
          <div className="min-w-0">
            <p
              className="font-mono text-[10px] font-bold uppercase tracking-[0.1em]"
              style={{ color: "var(--text-tertiary)" }}
            >
              {ui.phone[lang]}
            </p>
            <a
              href={phoneHref}
              className="spatial-focus mt-0.5 inline-block break-all font-mono text-xs font-semibold leading-relaxed tabular-nums sm:text-[13px]"
              style={{ color: emeraldHex }}
            >
              {phoneDisplay}
            </a>
          </div>
        </div>
      </div>

      {/* Do's / Don'ts / Urgent Sign cards */}
      <AnimatePresence initial={false} mode="wait">
        <motion.div
          key={`${procedure}-${lang}`}
          initial={reduced ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduced ? undefined : { opacity: 0, y: -6 }}
          transition={reduced ? INSTANT : { duration: 0.2, ease: EASE }}
          className="flex flex-col gap-4"
        >
          {guideCards.map((card) => {
            const CardIcon = card.icon;
            return (
              <div
                key={card.key}
                className="glass-1 flex flex-col gap-3 rounded-[18px] p-4 sm:p-5"
              >
                <div className="flex items-center gap-2">
                  <span
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-full"
                    style={{
                      backgroundColor: card.accentBg,
                      color: card.accent,
                    }}
                    aria-hidden="true"
                  >
                    <CardIcon size={15} strokeWidth={2.2} />
                  </span>
                  <h3
                    className={`text-[15px] font-bold tracking-[-0.01em] ${
                      lang !== "en" ? "font-devanagari" : ""
                    }`}
                    style={{ color: "var(--text-primary)" }}
                  >
                    {card.heading}
                  </h3>
                </div>
                <ul className="flex flex-col gap-2">
                  {card.items.map((item, index) => (
                    <li
                      key={index}
                      className={`flex items-start gap-2.5 rounded-[12px] px-3 py-2.5 text-[13px] leading-relaxed sm:text-sm ${
                        lang !== "en" ? "font-devanagari" : ""
                      }`}
                      style={cardStyle}
                    >
                      <span
                        className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
                        style={{ backgroundColor: card.accent }}
                        aria-hidden="true"
                      />
                      <span style={{ color: "var(--text-primary)" }}>
                        {item}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}

          {/* Emergency note */}
          <p
            className={`text-xs leading-relaxed ${
              lang !== "en" ? "font-devanagari" : ""
            }`}
            style={{ color: "var(--text-tertiary)" }}
          >
            {ui.urgentNote[lang]}
          </p>
        </motion.div>
      </AnimatePresence>

      {/* Subtle "Post-Op Care" link back to the main site Care section */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          href="/#care"
          className="spatial-focus inline-flex min-h-11 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold"
          style={{
            backgroundColor: "var(--surface-inset-bg)",
            borderTop: "1px solid var(--surface-hairline)",
            color: "var(--text-secondary)",
          }}
        >
          <HeartPulse
            size={14}
            strokeWidth={2.2}
            style={{ color: emeraldHex }}
            aria-hidden="true"
          />
          <span>Back to Care Section</span>
        </Link>
        <Link
          href="/"
          className="spatial-focus inline-flex min-h-11 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold"
          style={{
            backgroundColor: "var(--surface-inset-bg)",
            borderTop: "1px solid var(--surface-hairline)",
            color: "var(--text-tertiary)",
          }}
        >
          <span>Back to Full Site</span>
        </Link>
      </div>

      {/* Sticky bottom bar: Emergency Call + Book Follow-Up */}
      <div
        className="fixed inset-x-0 bottom-0 z-40 px-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:px-5"
        aria-label="Care guide quick actions"
      >
        <div className="glass-2 mx-auto flex max-w-[720px] items-center gap-2 rounded-2xl p-2 sm:rounded-full sm:px-3">
          <a
            href={phoneHref}
            className="spatial-focus inline-flex min-h-11 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full px-2.5 text-[11px] font-bold sm:gap-2 sm:px-3.5 sm:text-[13px]"
            style={{
              background: "var(--grad-rose)",
              color: "#FFFFFF",
              boxShadow: "0 10px 24px -8px rgba(244, 63, 94, 0.5)",
            }}
          >
            <Phone size={15} strokeWidth={2.3} className="shrink-0" aria-hidden="true" />
            <span className="truncate sm:hidden">Emergency Call</span>
            <span className="hidden whitespace-nowrap sm:inline">Emergency Call Clinic</span>
          </a>
          <Link
            href="/#book"
            className="spatial-focus cta-primary inline-flex min-h-11 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-full px-2.5 text-[11px] font-bold sm:gap-2 sm:px-3.5 sm:text-[13px]"
          >
            <CalendarCheck size={15} strokeWidth={2.3} className="shrink-0" aria-hidden="true" />
            <span className="truncate">Book Follow-Up</span>
          </Link>
        </div>
      </div>

      {/* AI voice receptionist — follows the guide's active language */}
      <VoiceAgentWidget language={lang} stickyBarOnDesktop />
    </div>
  );
}

/** Suspense fallback for the care guide body (hydration-clean static build). */
function CareGuideFallback() {
  return (
    <div
      className="flex min-h-[45vh] flex-col items-center justify-center gap-3"
      aria-busy="true"
    >
      <div
        className="h-9 w-9 animate-pulse rounded-full"
        style={{ backgroundColor: "var(--surface-inset-bg)" }}
        aria-hidden="true"
      />
      <p
        className="font-mono text-[11px] font-semibold uppercase tracking-[0.1em]"
        style={{ color: "var(--text-tertiary)" }}
      >
        Loading Post-Op Care Guide
      </p>
    </div>
  );
}

/**
 * Tri-lingual Post-Op Care Guide route body (`/care?procedure=<key>&lang=<code>`).
 * Client component wrapped in `<Suspense>` so `useSearchParams` does not break
 * static/production builds. Live clinic name, doctor, phone, and timings are
 * read from the shared clinic store and stay cross-tab synced.
 */
export function CareGuidePage() {
  const { profile } = useClinicStore();
  const { isLight } = useTheme();

  const backdrop = isLight
    ? "linear-gradient(180deg, #FFFFFF 0%, #F8FAFC 48%, #F4F7FB 100%)"
    : [
        "radial-gradient(62% 48% at 50% -10%, rgba(14,165,233,0.16) 0%, transparent 72%)",
        "radial-gradient(48% 42% at 88% 18%, rgba(79,70,229,0.16) 0%, transparent 68%)",
        "radial-gradient(44% 40% at 8% 76%, rgba(16,185,129,0.12) 0%, transparent 70%)",
      ].join(", ");
  const base = isLight ? "#F8FAFC" : "#060B14";
  const phoneHref = buildTelHref(profile.phoneDisplay);

  return (
    <div className="relative isolate flex min-h-screen flex-col overflow-x-clip">
      {/* Dual-mode ambient backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10"
        style={{ backgroundColor: base, backgroundImage: backdrop }}
      />

      {/* Compact glass top bar */}
      <header className="sticky top-0 z-40 px-2.5 pt-2.5 sm:px-4 sm:pt-3">
        <div
          className="glass-2 mx-auto flex max-w-[720px] items-center justify-between gap-2 rounded-2xl px-2.5 py-1.5 sm:px-4 sm:py-2"
          style={{ color: "var(--text-primary)" }}
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <BrandMark className="h-8 w-8 shrink-0 sm:h-9 sm:w-9" />
            <div className="min-w-0">
              <p className="truncate text-[13px] font-bold tracking-[-0.02em] sm:text-[15px]">
                {profile.clinicName}
              </p>
              <p
                className="truncate font-mono text-[10px] font-medium"
                style={{ color: "var(--text-tertiary)" }}
              >
                {profile.locationShort} &bull; Post-Op Care Guide
              </p>
            </div>
          </div>
          <Link
            href="/#care"
            className="spatial-focus inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3 text-xs font-semibold sm:px-4 sm:text-[13px]"
            style={{
              backgroundColor: "var(--surface-inset-bg)",
              borderTop: "1px solid var(--surface-hairline)",
              boxShadow: "var(--surface-inset-shadow)",
              color: "var(--text-secondary)",
            }}
          >
            <span>Back to Care</span>
          </Link>
        </div>
      </header>

      {/* Care Guide Body (Suspense-wrapped for static build safety) */}
      <main className="mx-auto flex w-full max-w-[720px] flex-1 flex-col gap-5 px-4 pb-32 pt-5 sm:gap-6 sm:px-5 sm:pt-7">
        <Suspense fallback={<CareGuideFallback />}>
          <CareGuideBody
            clinicName={profile.clinicFullName}
            doctorName={profile.doctorName}
            phoneHref={phoneHref}
            phoneDisplay={profile.phoneDisplay}
            timings={profile.timings}
          />
        </Suspense>
      </main>
    </div>
  );
}
