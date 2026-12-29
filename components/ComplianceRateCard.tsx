"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowUpRight,
  FileCheck2,
  Languages,
  LayoutGrid,
  Phone,
  Printer,
  QrCode,
  ShieldCheck,
  Stethoscope,
  X,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { createPortal } from "react-dom";
import { BrandMark } from "@/components/BrandMark";
import { useClinicStore } from "@/components/ClinicStoreProvider";
import { GridRipple, SkeletonSweep } from "@/components/MotionPrimitives";
import { useTheme } from "@/components/ThemeProvider";
import { type ClinicProcedure } from "@/lib/clinicStore";
import { EASE, INSTANT, SPRING } from "@/lib/motion";
import { buildQrMatrix, qrMatrixToSvgPath } from "@/lib/qr";
import {
  COMPLIANCE_META,
  CONSULTATION_FEE_LABEL,
  LANGUAGE_OPTIONS,
  PRICE_MODE_FEE_LABELS,
  RATE_CATEGORIES,
  RATE_COPY,
  formatFeeINR,
  formatFeeRangeINR,
  type RateCategory,
  type RateLanguage,
} from "@/lib/rates";

const DARK_ACCENT = "#38BDF8";
const LIGHT_ACCENT = "#0284C7";
const LANGUAGE_SWITCH_DELAY_MS = 220;
const QR_QUIET_ZONE = 4;

type ProcedureCat = Exclude<RateCategory, "all">;

const CATEGORY_VISUALS: Record<
  ProcedureCat,
  {
    bgVar: string;
    textVar: string;
    activeGradient: string;
    activeShadow: string;
    hoverBg: string;
  }
> = {
  diagnostics: {
    bgVar: "var(--cat-diag-bg)",
    textVar: "var(--cat-diag-text)",
    activeGradient: "linear-gradient(135deg, #0EA5E9 0%, #2563EB 100%)",
    activeShadow: "0 8px 20px -6px rgba(14, 165, 233, 0.48)",
    hoverBg: "hover:bg-sky-500/[0.08]",
  },
  restorative: {
    bgVar: "var(--cat-rest-bg)",
    textVar: "var(--cat-rest-text)",
    activeGradient: "linear-gradient(135deg, #10B981 0%, #0D9488 100%)",
    activeShadow: "0 8px 20px -6px rgba(16, 185, 129, 0.48)",
    hoverBg: "hover:bg-emerald-500/[0.08]",
  },
  implants: {
    bgVar: "var(--cat-imp-bg)",
    textVar: "var(--cat-imp-text)",
    activeGradient: "linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%)",
    activeShadow: "0 8px 20px -6px rgba(79, 70, 229, 0.48)",
    hoverBg: "hover:bg-indigo-500/[0.08]",
  },
};

const subscribeNoop = () => () => {};
const getClientMounted = () => true;
const getServerMounted = () => false;

/** Props for the Step 5 Maharashtra Compliance Rate Card section. */
export interface ComplianceRateCardProps {
  /** Initial active schedule language (defaults to English). */
  initialLanguage?: RateLanguage;
  /** Initial active category filter pill (defaults to All). */
  initialCategory?: RateCategory;
}

/** Forced light-mode CSS custom properties for print-ready standee artwork. */
const STANDEE_TOKEN_SCOPE = {
  "--accent-primary": "#0F766E",
  "--accent-emerald": "#059669",
  "--text-primary": "#0F172A",
} as CSSProperties;

type StandeeTab = "standee" | "stickers";

/** Number of compact sticker labels on the A4 prescription-pad sheet (3 x 6). */
const STICKER_SHEET_COUNT = 18;

/** Precompute a compact SVG path + module size for a printable QR payload. */
function buildQrSpec(payload: string): { size: number; path: string } {
  const matrix = buildQrMatrix(payload);
  return { size: matrix.length, path: qrMatrixToSvgPath(matrix) };
}

/** White-quiet-zone framed QR used inside print surfaces (print-optimized). */
function PrintableQrSvg({
  spec,
  label,
  className,
}: {
  spec: { size: number; path: string } | null;
  label: string;
  className: string;
}) {
  if (!spec) {
    return (
      <div
        className={className}
        aria-hidden="true"
        style={{ borderRadius: 8, backgroundColor: "#F1F5F9" }}
      />
    );
  }
  const viewBox = `-${QR_QUIET_ZONE} -${QR_QUIET_ZONE} ${
    spec.size + QR_QUIET_ZONE * 2
  } ${spec.size + QR_QUIET_ZONE * 2}`;
  return (
    <svg
      viewBox={viewBox}
      role="img"
      aria-label={label}
      className={className}
      shapeRendering="crispEdges"
    >
      <rect
        x={-QR_QUIET_ZONE}
        y={-QR_QUIET_ZONE}
        width={spec.size + QR_QUIET_ZONE * 2}
        height={spec.size + QR_QUIET_ZONE * 2}
        fill="#FFFFFF"
      />
      <path d={spec.path} fill="#0F172A" />
    </svg>
  );
}

/**
 * Step 5 Tri-Lingual Maharashtra Clinical Transparency Rate Card and
 * Printable Reception QR Standee Modal. Showcases SkeletonSweep on language
 * switches and GridRipple on modal reveals while honoring reduced motion,
 * dual themes (Spatial Dark / Clinical Light), and 360px mobile safety.
 */
export function ComplianceRateCard({
  initialLanguage = "en",
  initialCategory = "all",
}: ComplianceRateCardProps) {
  const { isLight } = useTheme();
  const { procedures, profile, compliance } = useClinicStore();
  const reduced = useReducedMotion() === true;
  const isMounted = useSyncExternalStore(
    subscribeNoop,
    getClientMounted,
    getServerMounted,
  );

  const [language, setLanguage] = useState<RateLanguage>(initialLanguage);
  const [category, setCategory] = useState<RateCategory>(initialCategory);
  const [isSwitchingLanguage, setIsSwitchingLanguage] = useState<boolean>(false);
  const [isStandeeOpen, setIsStandeeOpen] = useState<boolean>(false);
  const [standeeSession, setStandeeSession] = useState<number>(0);
  const [standeeTab, setStandeeTab] = useState<StandeeTab>("standee");

  const switchTimerRef = useRef<number | null>(null);
  const standeeTriggerRef = useRef<HTMLButtonElement>(null);
  const modalCloseBtnRef = useRef<HTMLButtonElement>(null);
  const wasStandeeOpenRef = useRef<boolean>(false);

  const accentHex = isLight ? LIGHT_ACCENT : DARK_ACCENT;
  const copy = RATE_COPY[language];
  const isDevanagari = language !== "en";
  const activeLangMeta =
    LANGUAGE_OPTIONS.find((item) => item.code === language) ??
    LANGUAGE_OPTIONS[0];
  const scriptClass = isDevanagari ? "font-devanagari" : "";

  const priceMode = compliance.rateCardPriceMode;

  /** Render a fee value honoring the DCI price-privacy display mode. */
  const renderFee = useCallback(
    (fee: number): string => {
      if (priceMode === "consultation") {
        return CONSULTATION_FEE_LABEL[language];
      }
      if (priceMode === "range") {
        return formatFeeRangeINR(fee);
      }
      return formatFeeINR(fee);
    },
    [priceMode, language],
  );

  /** Small localized label above each fee cell, adapting to the mode. */
  const feeLabel = PRICE_MODE_FEE_LABELS[priceMode][language];

  /** Slightly condensed fee typography so band / consultation labels fit 360px. */
  const feeCellClass =
    priceMode === "consultation"
      ? "text-[13px]"
      : priceMode === "range"
        ? "text-[14px] sm:text-[15px]"
        : "text-[16px]";

  /** Mode-aware fee column header (keeps exact-mode "Starting Fee" copy). */
  const feeColumnHeader =
    priceMode === "consultation"
      ? PRICE_MODE_FEE_LABELS.consultation[language]
      : priceMode === "range"
        ? PRICE_MODE_FEE_LABELS.range[language]
        : copy.columns.startingFee;

  const visibleProcedures = useMemo<readonly ClinicProcedure[]>(
    () => procedures.filter((item) => item.visible),
    [procedures],
  );

  const filteredProcedures = useMemo<readonly ClinicProcedure[]>(() => {
    if (category === "all") return visibleProcedures;
    return visibleProcedures.filter((item) => item.category === category);
  }, [category, visibleProcedures]);

  /**
   * SSR-safe origin: the QR payloads point at this very site, so we must read
   * `window.location.origin` only after mount (never at prerender time).
   * Before hydration falls back to the public demo origin.
   */
  const qrOrigin = useMemo(() => {
    if (isMounted && typeof window !== "undefined") {
      return window.location.origin;
    }
    return "https://aarogya-dental-demo.in";
  }, [isMounted]);

  /** Standee tab: dual-QR payloads (rate-card landing + private review shield). */
  const ratesQrPayload = useMemo(() => `${qrOrigin}/#rates`, [qrOrigin]);
  const reviewQrPayload = useMemo(() => `${qrOrigin}/review`, [qrOrigin]);

  /** Sticker sheet: every label links to the post-visit care guide. */
  const careQrPayload = useMemo(() => `${qrOrigin}/care`, [qrOrigin]);

  const ratesQrSpec = useMemo(
    () => (isMounted ? buildQrSpec(ratesQrPayload) : null),
    [isMounted, ratesQrPayload],
  );
  const reviewQrSpec = useMemo(
    () => (isMounted ? buildQrSpec(reviewQrPayload) : null),
    [isMounted, reviewQrPayload],
  );
  const careQrSpec = useMemo(
    () => (isMounted ? buildQrSpec(careQrPayload) : null),
    [isMounted, careQrPayload],
  );

  useEffect(() => {
    return () => {
      if (switchTimerRef.current !== null) {
        window.clearTimeout(switchTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isStandeeOpen) {
      if (wasStandeeOpenRef.current) {
        wasStandeeOpenRef.current = false;
        standeeTriggerRef.current?.focus();
      }
      return;
    }

    wasStandeeOpenRef.current = true;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.setAttribute("data-standee-open", "true");

    const focusTimer = window.setTimeout(() => {
      modalCloseBtnRef.current?.focus();
    }, 60);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsStandeeOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = prevOverflow;
      document.documentElement.removeAttribute("data-standee-open");
      document.documentElement.removeAttribute("data-standee-tab");
    };
  }, [isStandeeOpen]);

  /** Mirror the active print tab onto <html> so print CSS picks the @page. */
  useEffect(() => {
    if (!isStandeeOpen) return;
    document.documentElement.setAttribute(
      "data-standee-tab",
      standeeTab,
    );
  }, [isStandeeOpen, standeeTab]);

  const handleLanguageChange = useCallback(
    (next: RateLanguage) => {
      if (next === language) return;
      if (switchTimerRef.current !== null) {
        window.clearTimeout(switchTimerRef.current);
        switchTimerRef.current = null;
      }

      setLanguage(next);

      if (reduced) {
        setIsSwitchingLanguage(false);
        return;
      }

      setIsSwitchingLanguage(true);
      switchTimerRef.current = window.setTimeout(() => {
        setIsSwitchingLanguage(false);
        switchTimerRef.current = null;
      }, LANGUAGE_SWITCH_DELAY_MS);
    },
    [language, reduced],
  );

  const handleLanguageKeyDown = useCallback(
    (event: ReactKeyboardEvent<HTMLButtonElement>, index: number) => {
      if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
      event.preventDefault();
      const offset = event.key === "ArrowRight" ? 1 : -1;
      const nextIndex =
        (index + offset + LANGUAGE_OPTIONS.length) % LANGUAGE_OPTIONS.length;
      handleLanguageChange(LANGUAGE_OPTIONS[nextIndex].code);
    },
    [handleLanguageChange],
  );

  const openStandee = useCallback(() => {
    setStandeeSession((prev) => prev + 1);
    setIsStandeeOpen(true);
  }, []);

  const closeStandee = useCallback(() => {
    setIsStandeeOpen(false);
  }, []);

  const handlePrintStandee = useCallback(() => {
    window.print();
  }, []);

  const scrollToBook = useCallback(() => {
    const target = document.getElementById("book");
    if (!target) return;
    target.scrollIntoView({
      behavior: reduced ? "auto" : "smooth",
      block: "start",
    });
    if (window.location.hash !== "#book") {
      window.history.replaceState(null, "", "#book");
    }
  }, [reduced]);

  const skeletonAccent = isLight
    ? "rgba(14, 165, 233, 0.14)"
    : "rgba(56, 189, 248, 0.15)";
  const skeletonSurfaceClass = isLight
    ? "bg-sky-50/60"
    : "";

  const pillTransition = reduced ? INSTANT : SPRING.entrance;
  const cardTransition = reduced ? INSTANT : SPRING.entrance;
  const rowTransition = reduced ? INSTANT : { duration: 0.24, ease: EASE };

  return (
    <section
      id="rates"
      aria-labelledby="heading-rates"
      className="scroll-mt-32 xl:scroll-mt-24"
    >
      <motion.div
        initial={reduced ? false : { opacity: 1, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: "some" }}
        transition={cardTransition}
        className="glass-1 flex flex-col gap-5 rounded-[20px] p-4 sm:gap-6 sm:p-6 xl:p-7"
      >
        {/* Eyebrow Pill & Heading */}
        <div className="flex flex-col gap-3">
          <div
            className="inline-flex w-fit max-w-full items-center gap-2 rounded-2xl px-3.5 py-1.5 sm:rounded-full"
            style={{
              background: isLight
                ? "linear-gradient(135deg, rgba(224,242,254,0.85) 0%, rgba(224,231,255,0.85) 100%)"
                : "linear-gradient(135deg, rgba(14,165,233,0.16) 0%, rgba(79,70,229,0.18) 100%)",
              boxShadow: "inset 0 1px 0 rgba(255,255,255,0.45)",
            }}
          >
            <FileCheck2
              size={14}
              strokeWidth={2.2}
              className="shrink-0"
              style={{ color: "var(--accent-indigo)" }}
              aria-hidden="true"
            />
            <span
              className="font-mono text-[10px] font-semibold uppercase tracking-[0.06em] sm:text-[11px] sm:tracking-[0.09em]"
              style={{ color: "var(--text-primary)" }}
            >
              {COMPLIANCE_META.eyebrow}
            </span>
          </div>

          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={language}
              lang={activeLangMeta.htmlLang}
              initial={reduced ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? undefined : { opacity: 0, y: -6 }}
              transition={reduced ? INSTANT : { duration: 0.18, ease: EASE }}
              className={`flex flex-col gap-2 ${scriptClass}`}
            >
              <h2
                id="heading-rates"
                className={`text-[24px] font-bold tracking-[-0.025em] sm:text-[32px] xl:text-[36px] ${
                  isDevanagari ? "leading-[1.32]" : "leading-[1.15]"
                }`}
                style={{ color: "var(--text-primary)" }}
              >
                {copy.heading}{" "}
                <span className="text-gradient-brand">
                  {copy.headingAccent}
                </span>
              </h2>
              <p
                className="max-w-[66ch] text-sm leading-relaxed sm:text-[15px]"
                style={{ color: "var(--text-secondary)" }}
              >
                {copy.subheading}
              </p>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Top Controls: 3-Language Toggle + Reception QR Standee Action */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <span
              className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl md:inline-flex"
              style={{
                backgroundColor: "var(--surface-inset-bg)",
                color: "var(--accent-primary)",
                borderTop: "1px solid var(--surface-hairline)",
              }}
              aria-hidden="true"
            >
              <Languages size={17} strokeWidth={2} />
            </span>

            <div
              role="radiogroup"
              aria-label="Select rate card language"
              className="grid w-full grid-cols-3 gap-1 rounded-2xl p-1 sm:w-auto sm:min-w-[290px]"
              style={{
                backgroundColor: "var(--pill-track-bg)",
                borderTop: "1px solid var(--pill-track-spec)",
                boxShadow: "var(--surface-inset-shadow)",
              }}
            >
              {LANGUAGE_OPTIONS.map((option, index) => {
                const isActive = language === option.code;

                return (
                  <motion.button
                    key={option.code}
                    type="button"
                    role="radio"
                    aria-checked={isActive}
                    tabIndex={isActive ? 0 : -1}
                    lang={option.htmlLang}
                    onClick={() => handleLanguageChange(option.code)}
                    onKeyDown={(event) => handleLanguageKeyDown(event, index)}
                    whileTap={reduced ? undefined : { scale: 0.96 }}
                    transition={SPRING.pop}
                    className={`spatial-focus relative flex min-h-11 min-w-0 cursor-pointer items-center justify-center rounded-xl px-2.5 py-2 text-[13px] font-semibold transition-colors ${
                      option.code === "en" ? "" : "font-devanagari"
                    }`}
                  >
                    {isActive ? (
                      <motion.span
                        layoutId="rates-lang-active"
                        transition={pillTransition}
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 rounded-xl"
                        style={{
                          background: "var(--grad-brand)",
                          boxShadow: "0 8px 20px -8px rgba(14, 165, 233, 0.5)",
                        }}
                      />
                    ) : null}
                    <span
                      className="relative z-10 whitespace-nowrap leading-none"
                      style={{
                        color: isActive ? "#FFFFFF" : "var(--text-secondary)",
                      }}
                    >
                      {option.label}
                    </span>
                  </motion.button>
                );
              })}
            </div>
          </div>

          <motion.button
            ref={standeeTriggerRef}
            type="button"
            onClick={openStandee}
            whileTap={reduced ? undefined : { scale: 0.97 }}
            transition={SPRING.pop}
            className={`glass-3 spatial-focus inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full px-4 py-2.5 text-[13px] font-semibold transition-shadow hover:shadow-[var(--accent-glow)] sm:w-auto sm:px-5 ${scriptClass}`}
            style={{ color: "var(--text-primary)" }}
          >
            <QrCode
              size={17}
              strokeWidth={2}
              className="shrink-0"
              style={{ color: "var(--accent-primary)" }}
              aria-hidden="true"
            />
            <span lang={activeLangMeta.htmlLang}>{copy.previewStandee}</span>
          </motion.button>
        </div>

        {/* Category Filter Pills + Live Row Count */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div
            role="tablist"
            aria-label="Filter dental procedures by category"
            className="flex flex-wrap items-center gap-1.5"
          >
            {RATE_CATEGORIES.map((cat) => {
              const isActive = category === cat;
              const catVisual = cat === "all" ? null : CATEGORY_VISUALS[cat];

              return (
                <motion.button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setCategory(cat)}
                  whileTap={reduced ? undefined : { scale: 0.96 }}
                  transition={SPRING.pop}
                  className={`spatial-focus relative inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full px-3.5 py-2 text-xs font-semibold transition-colors sm:px-4 sm:text-[13px] ${scriptClass}`}
                  style={{
                    backgroundColor: catVisual
                      ? catVisual.bgVar
                      : "var(--surface-inset-bg)",
                  }}
                >
                  {isActive ? (
                    <motion.span
                      layoutId="rates-category-active"
                      transition={pillTransition}
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 rounded-full"
                      style={{
                        background: catVisual
                          ? catVisual.activeGradient
                          : "var(--grad-brand)",
                        boxShadow: catVisual
                          ? catVisual.activeShadow
                          : "0 8px 20px -6px rgba(14, 165, 233, 0.48)",
                      }}
                    />
                  ) : null}
                  <span
                    lang={activeLangMeta.htmlLang}
                    className="relative z-10 whitespace-nowrap"
                    style={{
                      color: isActive
                        ? "#FFFFFF"
                        : catVisual
                          ? catVisual.textVar
                          : "var(--text-secondary)",
                    }}
                  >
                    {copy.categories[cat]}
                  </span>
                </motion.button>
              );
            })}
          </div>

          <span
            lang={activeLangMeta.htmlLang}
            className={`hidden rounded-full px-3 py-1 font-mono text-[11px] font-medium tabular-nums sm:inline-flex ${scriptClass}`}
            style={{
              backgroundColor: "var(--surface-inset-bg)",
              color: "var(--text-tertiary)",
              borderTop: "1px solid var(--surface-hairline)",
            }}
          >
            {copy.countLabel(filteredProcedures.length)}
          </span>
        </div>

        {/* Procedure Table / Mobile Cards with SkeletonSweep Transition */}
        <div
          aria-live="polite"
          aria-busy={isSwitchingLanguage}
          className="relative min-h-[260px]"
        >
          <AnimatePresence mode="wait" initial={false}>
            {isSwitchingLanguage ? (
              <motion.div
                key="rates-skeleton"
                initial={reduced ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={reduced ? undefined : { opacity: 0 }}
                transition={reduced ? INSTANT : { duration: 0.14, ease: EASE }}
                className="flex flex-col gap-3"
                aria-label="Updating translated rate schedule"
              >
                <SkeletonSweep
                  lines={3}
                  height={14}
                  active={!reduced}
                  accent={skeletonAccent}
                  className={skeletonSurfaceClass}
                />
                <SkeletonSweep
                  lines={2}
                  height={14}
                  active={!reduced}
                  accent={skeletonAccent}
                  className={`hidden sm:block ${skeletonSurfaceClass}`}
                />
              </motion.div>
            ) : (
              <motion.div
                key={`${language}-${category}`}
                lang={activeLangMeta.htmlLang}
                initial={reduced ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? undefined : { opacity: 0, y: -6 }}
                transition={rowTransition}
                className={scriptClass}
              >
                {/* Desktop Airy Tonal Schedule (zero harsh boxed borders) */}
                <div
                  className="hidden overflow-hidden rounded-[20px] p-2 md:block"
                  style={{
                    backgroundColor: "var(--surface-inset-bg)",
                    boxShadow: "inset 0 1px 0 rgba(255,255,255,0.28)",
                  }}
                >
                  <div
                    className="grid grid-cols-[54px_minmax(0,1fr)_136px_138px_112px] items-center gap-3 px-4 py-2.5 text-[11px] font-bold uppercase tracking-[0.1em]"
                    style={{ color: "var(--text-tertiary)" }}
                  >
                    <span className="font-mono">#</span>
                    <span>{copy.columns.procedure}</span>
                    <span>{copy.columns.category}</span>
                    <span className="text-right">{feeColumnHeader}</span>
                    <span className="text-right">{copy.columns.action}</span>
                  </div>

                  <div className="flex flex-col gap-1">
                    {filteredProcedures.length === 0 ? (
                      <div
                        className="rounded-[14px] px-4 py-8 text-center text-sm"
                        style={{ color: "var(--text-secondary)" }}
                      >
                        No procedures are currently published in this category.
                      </div>
                    ) : (
                      filteredProcedures.map((proc, idx) => {
                      const catVisual = CATEGORY_VISUALS[proc.category];
                      return (
                        <motion.div
                          key={proc.id}
                          initial={reduced ? false : { opacity: 0, y: 6 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={
                            reduced
                              ? INSTANT
                              : { ...SPRING.entrance, delay: idx * 0.025 }
                          }
                          className={`group grid grid-cols-[54px_minmax(0,1fr)_136px_138px_112px] items-center gap-3 rounded-[14px] px-4 py-3 transition-colors ${catVisual.hoverBg}`}
                          style={{
                            backgroundColor:
                              idx % 2 === 1 ? "var(--surface-row-alt)" : "transparent",
                          }}
                        >
                          <span
                            className="inline-flex h-7 w-9 items-center justify-center rounded-lg font-mono text-[11px] font-bold tabular-nums"
                            style={{
                              backgroundColor: catVisual.bgVar,
                              color: catVisual.textVar,
                            }}
                          >
                            {proc.code}
                          </span>

                          <div className="min-w-0">
                            <p
                              className={`text-[15px] font-semibold tracking-[-0.01em] ${
                                isDevanagari ? "leading-[1.45]" : "leading-snug"
                              }`}
                              style={{ color: "var(--text-primary)" }}
                            >
                              {proc.title[language]}
                            </p>
                            <p
                              className="mt-0.5 text-xs leading-relaxed"
                              style={{ color: "var(--text-secondary)" }}
                            >
                              {proc.note[language]}
                            </p>
                          </div>

                          <div>
                            <span
                              className="inline-flex items-center rounded-full px-3 py-1 text-[11px] font-bold"
                              style={{
                                backgroundColor: catVisual.bgVar,
                                color: catVisual.textVar,
                              }}
                            >
                              {copy.categories[proc.category]}
                            </span>
                          </div>

                          <div className="text-right">
                            <span
                              className="block font-mono text-[10px] font-medium uppercase tracking-[0.08em]"
                              style={{ color: "var(--text-tertiary)" }}
                            >
                              {feeLabel}
                            </span>
                            <span
                              className={`font-mono font-bold tabular-nums transition-colors group-hover:text-[var(--accent-primary)] ${feeCellClass}`}
                              style={{ color: "var(--text-primary)" }}
                            >
                              {renderFee(proc.startingFee)}
                            </span>
                          </div>

                          <div className="flex justify-end">
                            <a
                              href="#book"
                              onClick={(event) => {
                                event.preventDefault();
                                scrollToBook();
                              }}
                              aria-label={`${copy.bookAriaPrefix} ${proc.title[language]}`}
                              className="spatial-focus inline-flex min-h-11 items-center gap-1 rounded-full px-4 text-xs font-bold transition-all hover:scale-[1.03] hover:bg-[linear-gradient(135deg,#10B981_0%,#059669_100%)] hover:text-white hover:shadow-[0_8px_18px_-6px_rgba(16,185,129,0.52)]"
                              style={{
                                backgroundColor: "var(--cat-rest-bg)",
                                color: "var(--cat-rest-text)",
                              }}
                            >
                              <span>{copy.bookLabel}</span>
                              <ArrowUpRight
                                size={14}
                                strokeWidth={2.2}
                                aria-hidden="true"
                              />
                            </a>
                          </div>
                        </motion.div>
                      );
                    })
                    )}
                  </div>
                </div>

                {/* Mobile 360px-Safe Soft Tonal Procedure Cards */}
                <div className="flex flex-col gap-2.5 md:hidden">
                  {filteredProcedures.length === 0 ? (
                    <div
                      className="rounded-[18px] p-6 text-center text-sm"
                      style={{
                        backgroundColor: "var(--surface-inset-bg)",
                        color: "var(--text-secondary)",
                      }}
                    >
                      No procedures are currently published in this category.
                    </div>
                  ) : (
                    filteredProcedures.map((proc, idx) => {
                    const catVisual = CATEGORY_VISUALS[proc.category];
                    return (
                      <motion.article
                        key={proc.id}
                        initial={reduced ? false : { opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={
                          reduced
                            ? INSTANT
                            : { ...SPRING.entrance, delay: idx * 0.025 }
                        }
                        className="flex flex-col gap-3 rounded-[18px] p-4"
                        style={{
                          backgroundColor: "var(--surface-inset-bg)",
                          boxShadow: "0 6px 20px -12px rgba(15,23,42,0.12), inset 0 1px 0 rgba(255,255,255,0.45)",
                        }}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 items-center gap-2">
                            <span
                              className="inline-flex h-6 shrink-0 items-center rounded-md px-2 font-mono text-[11px] font-bold tabular-nums"
                              style={{
                                backgroundColor: catVisual.bgVar,
                                color: catVisual.textVar,
                              }}
                            >
                              {proc.code}
                            </span>
                            <span
                              className="truncate rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                              style={{
                                backgroundColor: catVisual.bgVar,
                                color: catVisual.textVar,
                              }}
                            >
                              {copy.categories[proc.category]}
                            </span>
                          </div>

                          <div className="shrink-0 text-right">
                            <span
                              className="block font-mono text-[10px] font-medium uppercase tracking-[0.06em]"
                              style={{ color: "var(--text-tertiary)" }}
                            >
                              {feeLabel}
                            </span>
                            <span
                              className={`font-mono font-bold leading-none tabular-nums ${feeCellClass}`}
                              style={{ color: catVisual.textVar }}
                            >
                              {renderFee(proc.startingFee)}
                            </span>
                          </div>
                        </div>

                        <div className="min-w-0">
                          <h3
                            className={`text-[15px] font-bold tracking-[-0.01em] ${
                              isDevanagari ? "leading-[1.45]" : "leading-snug"
                            }`}
                            style={{ color: "var(--text-primary)" }}
                          >
                            {proc.title[language]}
                          </h3>
                          <p
                            className="mt-1 text-xs leading-relaxed"
                            style={{ color: "var(--text-secondary)" }}
                          >
                            {proc.note[language]}
                          </p>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-1">
                          <span
                            className="rounded-full px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.06em]"
                            style={{
                              backgroundColor: "var(--cat-imp-bg)",
                              color: "var(--cat-imp-text)",
                            }}
                          >
                            {profile.registrationNumber}
                          </span>
                          <a
                            href="#book"
                            onClick={(event) => {
                              event.preventDefault();
                              scrollToBook();
                            }}
                            aria-label={`${copy.bookAriaPrefix} ${proc.title[language]}`}
                            className="cta-whatsapp spatial-focus inline-flex min-h-11 items-center gap-1 rounded-full px-4 text-xs font-bold"
                          >
                            <span>{copy.bookLabel}</span>
                            <ArrowUpRight
                              size={14}
                              strokeWidth={2.2}
                              aria-hidden="true"
                            />
                          </a>
                        </div>
                      </motion.article>
                    );
                  })
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Regulatory Transparency Footer Strip */}
        <footer
          aria-label="Clinical registration and indicative fee disclosure"
          className="flex flex-col gap-3 rounded-[16px] p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-5"
          style={{
            backgroundColor: "var(--surface-inset-bg)",
            borderTop: "1px solid var(--surface-hairline)",
            boxShadow: "var(--surface-inset-shadow)",
          }}
        >
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5">
            <div className="flex items-center gap-2">
              <Stethoscope
                size={15}
                strokeWidth={2}
                className="shrink-0"
                style={{ color: "var(--accent-primary)" }}
                aria-hidden="true"
              />
              <div className="min-w-0">
                <span
                  lang={activeLangMeta.htmlLang}
                  className={`block text-[10px] font-medium uppercase tracking-[0.08em] ${scriptClass}`}
                  style={{ color: "var(--text-tertiary)" }}
                >
                  {copy.doctorLabel}
                </span>
                <span
                  className="block text-[13px] font-semibold"
                  style={{ color: "var(--text-primary)" }}
                >
                  {profile.doctorName}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <ShieldCheck
                size={15}
                strokeWidth={2.2}
                className="shrink-0"
                style={{ color: "var(--accent-indigo)" }}
                aria-hidden="true"
              />
              <div className="min-w-0">
                <span
                  lang={activeLangMeta.htmlLang}
                  className={`block text-[10px] font-medium uppercase tracking-[0.08em] ${scriptClass}`}
                  style={{ color: "var(--text-tertiary)" }}
                >
                  {copy.regLabel}
                </span>
                <span
                  className="inline-flex rounded-full px-2 py-0.5 font-mono text-[12px] font-bold tabular-nums"
                  style={{
                    backgroundColor: "var(--cat-imp-bg)",
                    color: "var(--cat-imp-text)",
                  }}
                >
                  {profile.registrationNumber}
                </span>
              </div>
            </div>
          </div>

          <p
            lang={activeLangMeta.htmlLang}
            className={`max-w-[52ch] text-xs leading-relaxed ${scriptClass}`}
            style={{ color: "var(--text-secondary)" }}
          >
            {copy.complianceNote}
          </p>
        </footer>
      </motion.div>

      {/* Portal-mounted Printable A5 Reception QR Standee Modal */}
      {isMounted
        ? createPortal(
            <AnimatePresence>
              {isStandeeOpen ? (
                <motion.div
                  key="standee-portal"
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="standee-modal-title"
                  initial={reduced ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={reduced ? undefined : { opacity: 0 }}
                  transition={reduced ? INSTANT : { duration: 0.22, ease: EASE }}
                  className="standee-portal-root fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/70 p-3 backdrop-blur-md sm:p-6"
                  onClick={(event) => {
                    if (event.target === event.currentTarget) {
                      closeStandee();
                    }
                  }}
                >
                  {/* Modal Glass Frame */}
                  <motion.div
                    initial={
                      reduced
                        ? false
                        : { opacity: 0, scale: 0.95, y: 12 }
                    }
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={
                      reduced
                        ? undefined
                        : { opacity: 0, scale: 0.96, y: 8 }
                    }
                    transition={reduced ? INSTANT : SPRING.entrance}
                    className="standee-modal-shell glass-2 relative my-auto flex w-full max-w-[460px] flex-col gap-4 overflow-hidden rounded-[24px] p-4 sm:p-5"
                  >
                    {/* GridRipple concentric reveal framed behind the acrylic standee */}
                    <motion.div
                      key={standeeSession}
                      aria-hidden="true"
                      initial={reduced ? { opacity: 0.16 } : { opacity: 0.95 }}
                      animate={{ opacity: reduced ? 0.16 : 0.14 }}
                      transition={
                        reduced
                          ? INSTANT
                          : { duration: 1.25, delay: 0.2, ease: EASE }
                      }
                      className="standee-no-print pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden"
                    >
                      <GridRipple
                        size={420}
                        accent={accentHex}
                        loop={false}
                        reduced={reduced}
                      />
                    </motion.div>

                    {/* Modal Header */}
                    <div className="standee-no-print relative z-10 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p
                          className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em]"
                          style={{ color: "var(--accent-primary)" }}
                        >
                          {standeeTab === "standee"
                            ? "A5 Print Preview"
                            : "A4 Print Preview"}
                        </p>
                        <h3
                          id="standee-modal-title"
                          className="truncate text-[15px] font-semibold tracking-[-0.015em]"
                          style={{ color: "var(--text-primary)" }}
                        >
                          {standeeTab === "standee"
                            ? "Reception QR Standee"
                            : "Prescription Pad QR Stickers"}
                        </h3>
                      </div>

                      <button
                        ref={modalCloseBtnRef}
                        type="button"
                        onClick={closeStandee}
                        aria-label="Close reception QR standee preview"
                        className="spatial-focus inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors hover:bg-[var(--surface-hover)]"
                        style={{
                          backgroundColor: "var(--pill-track-bg)",
                          borderTop: "1px solid var(--pill-track-spec)",
                          color: "var(--text-primary)",
                        }}
                      >
                        <X size={18} strokeWidth={2} aria-hidden="true" />
                      </button>
                    </div>

                    {/* 2-Tab Print Surface Switcher */}
                    <div
                      role="tablist"
                      aria-label="Select printable surface"
                      className="standee-no-print relative z-10 grid grid-cols-2 gap-1 rounded-2xl p-1"
                      style={{
                        backgroundColor: "var(--pill-track-bg)",
                        borderTop: "1px solid var(--pill-track-spec)",
                        boxShadow: "var(--surface-inset-shadow)",
                      }}
                    >
                      {(
                        [
                          {
                            id: "standee",
                            label: "Tabletop Standee",
                            Icon: QrCode,
                          },
                          {
                            id: "stickers",
                            label: "A4 Sticker Sheet",
                            Icon: LayoutGrid,
                          },
                        ] as const
                      ).map(({ id, label, Icon }) => {
                        const isActive = standeeTab === id;
                        return (
                          <motion.button
                            key={id}
                            type="button"
                            role="tab"
                            aria-selected={isActive}
                            onClick={() => setStandeeTab(id)}
                            whileTap={reduced ? undefined : { scale: 0.97 }}
                            transition={SPRING.pop}
                            className={`spatial-focus relative flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-2 py-2 text-[12px] font-semibold ${scriptClass}`}
                          >
                            {isActive ? (
                              <motion.span
                                layoutId="standee-tab-active"
                                transition={reduced ? INSTANT : SPRING.entrance}
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-0 rounded-xl"
                                style={{
                                  background: "var(--grad-brand)",
                                  boxShadow: "0 8px 20px -8px rgba(14, 165, 233, 0.5)",
                                }}
                              />
                            ) : null}
                            <Icon
                              size={15}
                              strokeWidth={2}
                              aria-hidden="true"
                              className="relative z-10 shrink-0"
                              style={{
                                color: isActive ? "#FFFFFF" : "var(--text-secondary)",
                              }}
                            />
                            <span
                              className="relative z-10 whitespace-nowrap"
                              style={{
                                color: isActive ? "#FFFFFF" : "var(--text-secondary)",
                              }}
                            >
                              {label}
                            </span>
                          </motion.button>
                        );
                      })}
                    </div>

                    {/* Standee surface (A5) — dual QR: rates + review shield */}
                    {standeeTab === "standee" ? (
                      <motion.div
                        id="qr-standee-print-area"
                        key={standeeSession}
                        initial={reduced ? false : { opacity: 0, scale: 0.94 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={
                          reduced
                            ? INSTANT
                            : { ...SPRING.entrance, delay: 0.08 }
                        }
                        style={STANDEE_TOKEN_SCOPE}
                        className="relative z-10 mx-auto flex w-full max-w-[360px] flex-col items-center overflow-hidden rounded-[20px] border border-slate-200 bg-white px-5 pb-5 pt-0 text-center text-slate-900 shadow-[0_20px_50px_rgba(2,6,23,0.45),inset_0_1px_0_rgba(255,255,255,0.9)]"
                      >
                        {/* Top clinical accent band */}
                        <div
                          className="mb-4 h-1.5 w-[calc(100%+2.5rem)] bg-teal-700"
                          aria-hidden="true"
                        />

                        <div className="mb-2 flex items-center justify-center">
                          <BrandMark className="h-10 w-10" />
                        </div>

                        <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.14em] text-teal-700">
                          {COMPLIANCE_META.standeeEyebrow}
                        </p>

                        <p className="mt-2 text-[15px] font-bold leading-snug tracking-[-0.02em] text-slate-900">
                          {profile.clinicFullName} — {profile.locationShort}
                        </p>

                      {/* Dual-QR Scan Grid (Rate Card + Review Shield) */}
                      <div className="mt-4 flex w-full items-stretch justify-center gap-3">
                        <div className="flex flex-1 flex-col items-center gap-1.5 rounded-2xl border border-slate-200 bg-slate-50 p-2.5 shadow-inner">
                          <PrintableQrSvg
                            spec={ratesQrSpec}
                            label={`QR code opening the ${profile.clinicName} 3-language rate card and slot booking page`}
                            className="h-[112px] w-[112px] rounded-lg bg-white"
                          />
                          <span className="px-1 text-center text-[9px] font-bold uppercase tracking-[0.06em] text-slate-600">
                            3-Language Rate Card &amp; Slot Booking
                          </span>
                        </div>
                        <div className="flex flex-1 flex-col items-center gap-1.5 rounded-2xl border border-slate-200 bg-slate-50 p-2.5 shadow-inner">
                          <PrintableQrSvg
                            spec={reviewQrSpec}
                            label={`QR code opening the private ${profile.clinicName} review shield`}
                            className="h-[112px] w-[112px] rounded-lg bg-white"
                          />
                          <span className="px-1 text-center text-[9px] font-bold uppercase tracking-[0.06em] text-slate-600">
                            Share Your Visit Experience
                          </span>
                        </div>
                      </div>

                      {/* Tri-lingual Scan Instruction */}
                      <p className="font-devanagari mt-3 max-w-[30ch] text-[12px] font-semibold leading-[1.45] text-slate-800">
                        {COMPLIANCE_META.standeeScanLine}
                      </p>

                      {/* Live Synced Starting Fees Summary inside Standee */}
                      <div className="mt-3 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-left">
                        <div className="mb-1.5 flex items-center justify-between gap-2 border-b border-slate-200 pb-1">
                          <span className="font-mono text-[9px] font-bold uppercase tracking-[0.1em] text-teal-700">
                            {priceMode === "range"
                              ? "Published Fees (Indicative Band)"
                              : priceMode === "consultation"
                                ? "Published Fees (On Consultation)"
                                : "Published Fees (Starting)"}
                          </span>
                          <span className="font-mono text-[9px] font-semibold text-slate-500">
                            {visibleProcedures.length} Listed
                          </span>
                        </div>
                        {visibleProcedures.length === 0 ? (
                          <p className="py-1 text-center text-[10px] text-slate-500">
                            Contact reception for current schedule.
                          </p>
                        ) : (
                          <div className="flex max-h-[126px] flex-col gap-1 overflow-y-auto pr-0.5">
                            {visibleProcedures.map((proc) => (
                              <div
                                key={proc.id}
                                className="flex items-baseline justify-between gap-2 text-[10px] leading-tight"
                              >
                                <span className="min-w-0 truncate font-medium text-slate-700">
                                  {proc.code}. {proc.title[language]}
                                </span>
                                <span className="shrink-0 font-mono font-bold tabular-nums text-slate-900">
                                  {renderFee(proc.startingFee)}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Registration & Contact Footer */}
                      <div className="mt-3 grid w-full grid-cols-2 gap-2 border-t border-slate-200 pt-3 text-left">
                        <div className="rounded-xl bg-slate-50 px-2.5 py-2">
                          <span className="block font-mono text-[9px] font-semibold uppercase tracking-[0.1em] text-slate-500">
                            Reg. No.
                          </span>
                          <span className="mt-0.5 block font-mono text-[12px] font-bold tabular-nums text-slate-900">
                            {profile.registrationNumber}
                          </span>
                        </div>
                        <div className="rounded-xl bg-slate-50 px-2.5 py-2">
                          <span className="flex items-center gap-1 font-mono text-[9px] font-semibold uppercase tracking-[0.1em] text-slate-500">
                            <Phone size={10} strokeWidth={2.2} aria-hidden="true" />
                            <span>Contact</span>
                          </span>
                          <span className="mt-0.5 block whitespace-nowrap font-mono text-[11px] font-bold tabular-nums text-slate-900 sm:text-[12px]">
                            {profile.phoneDisplay}
                          </span>
                        </div>
                      </div>

                      <div className="mt-2.5 flex w-full flex-col gap-0.5 text-[10px] font-medium text-slate-500">
                        <span>{profile.doctorName}</span>
                        <span>{profile.timings}</span>
                        <span>{profile.address}</span>
                      </div>
                      </motion.div>
                    ) : (
                      /* A4 Prescription-Pad QR Sticker Sheet (3 x 6 grid) */
                      <motion.div
                        id="qr-sticker-sheet-print-area"
                        key={`stickers-${standeeSession}`}
                        initial={reduced ? false : { opacity: 0, scale: 0.96 }}
                        animate={{ opacity: 1, scale: 1 }}
                        transition={
                          reduced
                            ? INSTANT
                            : { ...SPRING.entrance, delay: 0.08 }
                        }
                        style={STANDEE_TOKEN_SCOPE}
                        className="relative z-10 mx-auto flex w-full max-w-[560px] flex-col items-center overflow-hidden rounded-[20px] border border-slate-200 bg-white px-4 pb-4 pt-3 text-slate-900 shadow-[0_20px_50px_rgba(2,6,23,0.45),inset_0_1px_0_rgba(255,255,255,0.9)]"
                      >
                        <div
                          className="mb-3 h-1.5 w-[calc(100%+2rem)] bg-teal-700"
                          aria-hidden="true"
                        />

                        <div className="mb-2 flex items-center justify-center gap-2">
                          <BrandMark className="h-7 w-7" />
                          <div className="min-w-0 text-left">
                            <p className="font-mono text-[9px] font-semibold uppercase tracking-[0.12em] text-teal-700">
                              Prescription Pad QR Stickers
                            </p>
                            <p className="truncate text-[13px] font-bold tracking-[-0.01em] text-slate-900">
                              {profile.clinicFullName}
                            </p>
                          </div>
                        </div>

                        <div className="grid w-full grid-cols-3 gap-1.5">
                          {Array.from(
                            { length: STICKER_SHEET_COUNT },
                            (_, index) => index,
                          ).map((index) => (
                            <div
                              key={index}
                              className="sticker-label flex flex-col items-center gap-1 rounded-lg border border-slate-300 bg-white px-1.5 py-2 text-center"
                            >
                              <PrintableQrSvg
                                spec={careQrSpec}
                                label={`QR code opening the ${profile.clinicName} post-visit care guide`}
                                className="h-[64px] w-[64px] rounded bg-white"
                              />
                              <span className="w-full truncate px-0.5 text-[8px] font-bold text-slate-900">
                                {profile.clinicName}
                              </span>
                              <span className="text-[8px] font-bold uppercase tracking-[0.04em] text-slate-800">
                                Scan for Care Guide &amp; Next Slot
                              </span>
                              <span className="text-[8px] font-medium tabular-nums text-slate-500">
                                {profile.phoneDisplay}
                              </span>
                            </div>
                          ))}
                        </div>

                        <p className="mt-2.5 w-full text-center text-[8px] font-medium text-slate-500">
                          {profile.doctorName} · {profile.registrationNumber} ·{" "}
                          {profile.address}
                        </p>
                      </motion.div>
                    )}

                    {/* Modal Footer Actions */}
                    <div className="standee-no-print relative z-10 flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end">
                      <button
                        type="button"
                        onClick={closeStandee}
                        className="spatial-focus inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-full px-5 py-2.5 text-[13px] font-semibold transition-colors hover:bg-[var(--surface-hover)]"
                        style={{
                          backgroundColor: "var(--pill-track-bg)",
                          borderTop: "1px solid var(--pill-track-spec)",
                          color: "var(--text-primary)",
                        }}
                      >
                        <X size={15} strokeWidth={2} aria-hidden="true" />
                        <span>Close</span>
                      </button>

                      <motion.button
                        type="button"
                        onClick={handlePrintStandee}
                        whileTap={reduced ? undefined : { scale: 0.97 }}
                        transition={SPRING.pop}
                        className="cta-primary spatial-focus inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full px-5 py-2.5 text-[13px] font-semibold"
                      >
                        <Printer size={16} strokeWidth={2} aria-hidden="true" />
                        <span>
                          {standeeTab === "standee"
                            ? "Print A5 Standee"
                            : "Print A4 Sheet / Save PDF"}
                        </span>
                      </motion.button>
                    </div>
                  </motion.div>
                </motion.div>
              ) : null}
            </AnimatePresence>,
            document.body,
          )
        : null}
    </section>
  );
}
