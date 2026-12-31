"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  AlertTriangle,
  CalendarCheck2,
  CheckCircle2,
  Download,
  FileCode2,
  Globe,
  LayoutGrid,
  MapPin,
  MessageCircle,
  Phone,
  Printer,
  QrCode,
  RotateCcw,
  ShieldCheck,
  Star,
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
} from "react";
import { createPortal } from "react-dom";
import { BrandMark } from "@/components/BrandMark";
import { useClinicStore } from "@/components/ClinicStoreProvider";
import { useTheme } from "@/components/ThemeProvider";
import { EASE, INSTANT, SPRING } from "@/lib/motion";
import {
  QR_ASSET_SPECS,
  QR_PRINT_DEFAULTS,
  buildQrFilename,
  buildQrVectorGeometry,
  downloadQrPng,
  downloadQrSvg,
  sanitizeQrBaseUrl,
  stripTrailingSlashes,
  type QrAssetKind,
  type QrVectorGeometry,
} from "@/lib/qrAssets";
import { normalizeWhatsAppDigits } from "@/lib/security";

/** Modal surface identifiers for the two printable PDF views. */
type AdminPrintModalKind = "a5-standee" | "a4-stickers";

/** Exact count of peel-and-stick labels arranged in a 3 x 5 A4 grid. */
const RX_STICKER_COUNT = 15;

/** Forced light-mode tokens scoped strictly to physical print surfaces. */
const PRINT_LIGHT_SCOPE = {
  colorScheme: "light",
} as CSSProperties;

const subscribeNoop = () => () => {};
const getClientMounted = () => true;
const getServerMounted = () => false;

/** Format a digits-only WhatsApp number cleanly for reception standee print. */
function formatWhatsAppDisplay(rawDigits: string): string {
  const digits = normalizeWhatsAppDigits(rawDigits);
  if (!digits) return "";
  if (digits.length === 12 && digits.startsWith("91")) {
    return `+91 ${digits.slice(2, 7)} ${digits.slice(7)}`;
  }
  return `+${digits}`;
}

/** Pure SVG renderer for a crisp white-framed ECC-H QR graphic. */
function QrVectorPreview({
  geometry,
  label,
  className,
}: {
  geometry: QrVectorGeometry | null;
  label: string;
  className: string;
}) {
  if (!geometry) {
    return (
      <div
        aria-hidden="true"
        className={`${className} rounded-lg bg-slate-100`}
      />
    );
  }
  const margin = QR_PRINT_DEFAULTS.quietZoneModules;
  const extent = geometry.size + margin * 2;
  const viewBox = `-${margin} -${margin} ${extent} ${extent}`;

  return (
    <svg
      viewBox={viewBox}
      role="img"
      aria-label={label}
      className={className}
      shapeRendering="crispEdges"
      style={{ backgroundColor: QR_PRINT_DEFAULTS.lightColor }}
    >
      <rect
        x={-margin}
        y={-margin}
        width={extent}
        height={extent}
        fill={QR_PRINT_DEFAULTS.lightColor}
      />
      <path d={geometry.path} fill={QR_PRINT_DEFAULTS.darkColor} />
    </svg>
  );
}

/** Icon lookup for each of the 3 QR asset preview cards. */
function AssetIcon({ kind }: { kind: QrAssetKind }) {
  if (kind === "booking") {
    return <CalendarCheck2 size={16} strokeWidth={2.1} aria-hidden="true" />;
  }
  if (kind === "review") {
    return <ShieldCheck size={16} strokeWidth={2.1} aria-hidden="true" />;
  }
  return <Stethoscope size={16} strokeWidth={2.1} aria-hidden="true" />;
}

/**
 * Admin Setup card providing dynamic base-URL override, 3 client-side ECC-H
 * QR codes with HD PNG (1024x1024) and vector SVG downloads, plus isolated
 * print-ready modals for the A5 Dual-QR Reception Standee and A4 Rx Pad QR
 * Sticker Sheet (3x5, 15 labels).
 */
export function AdminQrStandeeCard() {
  const { isLight } = useTheme();
  const { profile } = useClinicStore();
  const reduced = useReducedMotion() === true;
  const isMounted = useSyncExternalStore(
    subscribeNoop,
    getClientMounted,
    getServerMounted,
  );

  const [customDomainInput, setCustomDomainInput] = useState<string>("");
  const [downloadStatus, setDownloadStatus] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [openModal, setOpenModal] = useState<AdminPrintModalKind | null>(null);

  const standeeBtnRef = useRef<HTMLButtonElement>(null);
  const stickerBtnRef = useRef<HTMLButtonElement>(null);
  const lastTriggerRef = useRef<AdminPrintModalKind | null>(null);
  const closeModalBtnRef = useRef<HTMLButtonElement>(null);
  const statusTimerRef = useRef<number | null>(null);

  const defaultOrigin = useMemo(() => {
    if (!isMounted || typeof window === "undefined") return "";
    return stripTrailingSlashes(window.location.origin);
  }, [isMounted]);

  const customValidation = useMemo(() => {
    const trimmed = customDomainInput.trim();
    if (!trimmed) return null;
    return sanitizeQrBaseUrl(trimmed);
  }, [customDomainInput]);

  const activeBaseUrl = useMemo(() => {
    if (customValidation?.ok) {
      return customValidation.url;
    }
    return defaultOrigin;
  }, [customValidation, defaultOrigin]);

  const usingCustomDomain = Boolean(customValidation?.ok);

  const qrTargets = useMemo(() => {
    return {
      booking: activeBaseUrl ? `${activeBaseUrl}/#book` : "",
      review: activeBaseUrl ? `${activeBaseUrl}/review` : "",
      care: activeBaseUrl ? `${activeBaseUrl}/care` : "",
    } satisfies Record<QrAssetKind, string>;
  }, [activeBaseUrl]);

  const qrGeometries = useMemo<Record<QrAssetKind, QrVectorGeometry | null>>(() => {
    if (!isMounted || !activeBaseUrl) {
      return { booking: null, review: null, care: null };
    }
    const buildSafe = (payload: string): QrVectorGeometry | null => {
      try {
        return buildQrVectorGeometry(payload);
      } catch {
        return null;
      }
    };
    return {
      booking: buildSafe(qrTargets.booking),
      review: buildSafe(qrTargets.review),
      care: buildSafe(qrTargets.care),
    };
  }, [isMounted, activeBaseUrl, qrTargets]);

  useEffect(() => {
    return () => {
      if (statusTimerRef.current !== null) {
        window.clearTimeout(statusTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!openModal) {
      if (lastTriggerRef.current === "a5-standee") {
        standeeBtnRef.current?.focus();
      } else if (lastTriggerRef.current === "a4-stickers") {
        stickerBtnRef.current?.focus();
      }
      lastTriggerRef.current = null;
      return;
    }

    lastTriggerRef.current = openModal;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.setAttribute("data-admin-print-open", "true");
    document.documentElement.setAttribute("data-admin-print-kind", openModal);

    const focusTimer = window.setTimeout(() => {
      closeModalBtnRef.current?.focus();
    }, 60);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpenModal(null);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
      document.documentElement.removeAttribute("data-admin-print-open");
      document.documentElement.removeAttribute("data-admin-print-kind");
    };
  }, [openModal]);

  const markDownloadSaved = useCallback((key: string) => {
    setDownloadStatus(key);
    if (statusTimerRef.current !== null) {
      window.clearTimeout(statusTimerRef.current);
    }
    statusTimerRef.current = window.setTimeout(() => {
      setDownloadStatus(null);
      statusTimerRef.current = null;
    }, 2000);
  }, []);

  const clinicLabel = profile.clinicFullName.trim() || profile.clinicName.trim() || "Dental Clinic";
  const clinicShortLabel = profile.clinicName.trim() || clinicLabel;
  const whatsappDisplay = formatWhatsAppDisplay(profile.whatsappNumber);
  const showDistinctWhatsApp =
    Boolean(whatsappDisplay) &&
    normalizeWhatsAppDigits(whatsappDisplay) !==
      normalizeWhatsAppDigits(profile.phoneDisplay);

  const handleDownload = useCallback(
    async (kind: QrAssetKind, format: "png" | "svg") => {
      const payload = qrTargets[kind];
      if (!payload) return;
      const key = `${kind}-${format}`;
      const filename = buildQrFilename(clinicLabel, kind, format);
      setDownloadError(null);
      setBusyKey(key);

      try {
        if (format === "png") {
          await downloadQrPng(payload, filename);
        } else {
          await downloadQrSvg(payload, filename);
        }
        markDownloadSaved(key);
      } catch {
        setDownloadError(
          `Could not generate ${format.toUpperCase()} for this QR code. Please try again.`,
        );
      } finally {
        setBusyKey(null);
      }
    },
    [clinicLabel, markDownloadSaved, qrTargets],
  );

  const handlePrint = useCallback(() => {
    window.print();
  }, []);

  const inputStyle = {
    backgroundColor: "var(--surface-inset-bg)",
    borderTop: "1px solid var(--glass-1-spec)",
    boxShadow: "var(--surface-inset-shadow)",
    color: "var(--text-primary)",
  };

  const getKindPalette = (kind: QrAssetKind) => {
    if (kind === "booking") {
      return {
        bg: "var(--cat-diag-bg)",
        text: "var(--cat-diag-text)",
      };
    }
    if (kind === "review") {
      return {
        bg: "var(--cat-imp-bg)",
        text: "var(--cat-imp-text)",
      };
    }
    return {
      bg: "var(--cat-rest-bg)",
      text: isLight ? "#047857" : "#6EE7B7",
    };
  };

  return (
    <>
      <section
        aria-labelledby="admin-qr-assets-heading"
        className="glass-1 flex flex-col gap-5 rounded-[22px] p-4 sm:p-6"
      >
        {/* Card Header */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <span
              className="grid h-10 w-10 shrink-0 place-items-center rounded-xl"
              style={{
                backgroundColor: "var(--cat-rest-bg)",
                color: isLight ? "#047857" : "#6EE7B7",
              }}
              aria-hidden="true"
            >
              <QrCode size={19} strokeWidth={2.1} />
            </span>
            <div>
              <h2
                id="admin-qr-assets-heading"
                className="text-[16px] font-bold tracking-[-0.01em]"
                style={{ color: "var(--text-primary)" }}
              >
                Reception QR Standee &amp; Printable Assets
              </h2>
              <p
                className="text-xs"
                style={{ color: "var(--text-secondary)" }}
              >
                Client-side ECC-H QR codes auto-synced with your clinic profile
                for acrylic standees, Rx stickers, and HD print exports.
              </p>
            </div>
          </div>

          <span
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.06em]"
            style={{
              backgroundColor: "var(--cat-rest-bg)",
              color: isLight ? "#047857" : "#6EE7B7",
            }}
          >
            <CheckCircle2 size={13} strokeWidth={2.2} aria-hidden="true" />
            ECC-H &bull; 1024px Ready
          </span>
        </div>

        {/* Dynamic Base URL Override */}
        <div
          className="flex flex-col gap-3 rounded-[18px] p-3.5 sm:p-4"
          style={{
            backgroundColor: "var(--surface-inset-bg)",
            borderTop: "1px solid var(--surface-hairline)",
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="qr-custom-domain"
              className="inline-flex items-center gap-1.5 text-xs font-semibold"
              style={{ color: "var(--text-primary)" }}
            >
              <Globe
                size={14}
                strokeWidth={2.1}
                style={{ color: "var(--accent-primary)" }}
                aria-hidden="true"
              />
              <span>Custom Live Domain (Optional)</span>
            </label>

            <span
              className="inline-flex items-center rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.06em]"
              style={{
                backgroundColor: usingCustomDomain
                  ? "var(--cat-imp-bg)"
                  : "var(--cat-diag-bg)",
                color: usingCustomDomain
                  ? "var(--cat-imp-text)"
                  : "var(--cat-diag-text)",
              }}
            >
              {usingCustomDomain ? "Custom Client Domain" : "Current Site Origin"}
            </span>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <input
              id="qr-custom-domain"
              type="url"
              inputMode="url"
              autoComplete="off"
              spellCheck={false}
              value={customDomainInput}
              onChange={(event) => setCustomDomainInput(event.target.value)}
              placeholder={defaultOrigin || "https://smile32dental.in"}
              aria-invalid={customValidation?.ok === false}
              aria-describedby="qr-custom-domain-hint"
              className="spatial-focus min-h-11 flex-1 rounded-[14px] px-3.5 font-mono text-[13px] placeholder:opacity-55"
              style={inputStyle}
            />

            {customDomainInput ? (
              <motion.button
                type="button"
                onClick={() => setCustomDomainInput("")}
                whileTap={reduced ? undefined : { scale: 0.97 }}
                transition={SPRING.pop}
                className="spatial-focus inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-[14px] px-4 text-xs font-semibold whitespace-nowrap"
                style={{
                  backgroundColor: "var(--glass-1-bg)",
                  borderTop: "1px solid var(--surface-hairline)",
                  color: "var(--text-secondary)",
                }}
              >
                <RotateCcw size={14} strokeWidth={2} aria-hidden="true" />
                <span>Use Default</span>
              </motion.button>
            ) : null}
          </div>

          <div
            id="qr-custom-domain-hint"
            className="flex flex-col gap-1 text-[11px] leading-relaxed"
          >
            {customValidation?.ok === false ? (
              <p
                role="alert"
                className="inline-flex items-center gap-1.5 font-medium"
                style={{ color: isLight ? "#B45309" : "#FCD34D" }}
              >
                <AlertTriangle size={13} strokeWidth={2.2} aria-hidden="true" />
                <span>
                  {customValidation.error} Showing default site QRs until valid.
                </span>
              </p>
            ) : customValidation?.ok && customValidation.upgradedFromHttp ? (
              <p style={{ color: isLight ? "#047857" : "#6EE7B7" }}>
                Auto-upgraded to <span className="font-mono font-semibold">{customValidation.url}</span>{" "}
                for secure print QR codes.
              </p>
            ) : (
              <p style={{ color: "var(--text-tertiary)" }}>
                Leave blank to use this site&apos;s live URL, or enter a paying
                client&apos;s domain (e.g.{" "}
                <span className="font-mono">https://smile32dental.in</span>) to
                regenerate all QR codes instantly.
              </p>
            )}

            <p
              className="break-all font-mono text-[11px]"
              style={{ color: "var(--text-secondary)" }}
            >
              Active Base URL:{" "}
              <span className="font-semibold" style={{ color: "var(--text-primary)" }}>
                {activeBaseUrl || "Detecting current origin..."}
              </span>
            </p>
          </div>
        </div>

        {/* Download Error Notice */}
        <AnimatePresence initial={false}>
          {downloadError ? (
            <motion.div
              key="qr-download-error"
              role="alert"
              initial={reduced ? false : { opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? undefined : { opacity: 0, y: -4 }}
              transition={reduced ? INSTANT : { duration: 0.16, ease: EASE }}
              className="flex items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5 text-xs font-medium"
              style={{
                backgroundColor: "rgba(244, 63, 94, 0.12)",
                color: isLight ? "#BE123C" : "#FDA4AF",
              }}
            >
              <span className="inline-flex items-center gap-2">
                <AlertTriangle size={15} strokeWidth={2.2} aria-hidden="true" />
                {downloadError}
              </span>
              <button
                type="button"
                onClick={() => setDownloadError(null)}
                aria-label="Dismiss QR download error"
                className="spatial-focus inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full"
              >
                <X size={15} strokeWidth={2} aria-hidden="true" />
              </button>
            </motion.div>
          ) : null}
        </AnimatePresence>

        {/* 3 Live Auto-Synced QR Preview Cards */}
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
          {QR_ASSET_SPECS.map((spec) => {
            const palette = getKindPalette(spec.kind);
            const targetUrl = qrTargets[spec.kind];
            const pngKey = `${spec.kind}-png`;
            const svgKey = `${spec.kind}-svg`;
            const pngSaved = downloadStatus === pngKey;
            const svgSaved = downloadStatus === svgKey;

            return (
              <article
                key={spec.kind}
                className="flex flex-col justify-between gap-3.5 rounded-[18px] p-4"
                style={{
                  backgroundColor: "var(--surface-inset-bg)",
                  borderTop: "1px solid var(--surface-hairline)",
                }}
              >
                <div className="flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className="grid h-8 w-8 shrink-0 place-items-center rounded-lg"
                        style={{
                          backgroundColor: palette.bg,
                          color: palette.text,
                        }}
                      >
                        <AssetIcon kind={spec.kind} />
                      </span>
                      <span
                        className="rounded-full px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.06em]"
                        style={{
                          backgroundColor: palette.bg,
                          color: palette.text,
                        }}
                      >
                        {spec.surfaceTag}
                      </span>
                    </div>
                  </div>

                  <div>
                    <h3
                      className="text-[13.5px] font-bold leading-snug tracking-[-0.01em]"
                      style={{ color: "var(--text-primary)" }}
                    >
                      {spec.title}
                    </h3>
                    <p
                      className="mt-1 text-[11.5px] leading-relaxed"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      {spec.subtitle}
                    </p>
                  </div>

                  {/* White quiet-zone QR preview frame */}
                  <div className="mx-auto flex w-full max-w-[180px] items-center justify-center rounded-2xl border border-slate-200 bg-white p-2.5 shadow-sm">
                    <QrVectorPreview
                      geometry={qrGeometries[spec.kind]}
                      label={`${spec.title} for ${clinicLabel}`}
                      className="aspect-square w-full"
                    />
                  </div>

                  <p
                    className="break-all rounded-xl px-2.5 py-2 font-mono text-[10.5px] leading-snug"
                    style={{
                      backgroundColor: "var(--glass-1-bg)",
                      color: "var(--text-secondary)",
                    }}
                    title={targetUrl}
                  >
                    {targetUrl || `…${spec.path}`}
                  </p>
                </div>

                {/* HD PNG + Vector SVG Download Controls */}
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-1 xl:grid-cols-2">
                  <motion.button
                    type="button"
                    disabled={!targetUrl || busyKey === pngKey}
                    onClick={() => void handleDownload(spec.kind, "png")}
                    whileTap={reduced ? undefined : { scale: 0.97 }}
                    transition={SPRING.pop}
                    className="spatial-focus inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 text-[11.5px] font-bold transition-opacity disabled:cursor-not-allowed disabled:opacity-55"
                    style={{
                      background: pngSaved
                        ? "var(--grad-emerald)"
                        : "var(--grad-brand)",
                      color: "#FFFFFF",
                    }}
                  >
                    {pngSaved ? (
                      <CheckCircle2 size={14} strokeWidth={2.2} aria-hidden="true" />
                    ) : (
                      <Download size={14} strokeWidth={2.1} aria-hidden="true" />
                    )}
                    <span className="whitespace-nowrap">
                      {pngSaved
                        ? "PNG Saved"
                        : busyKey === pngKey
                          ? "Exporting..."
                          : "Download PNG (HD)"}
                    </span>
                  </motion.button>

                  <motion.button
                    type="button"
                    disabled={!targetUrl || busyKey === svgKey}
                    onClick={() => void handleDownload(spec.kind, "svg")}
                    whileTap={reduced ? undefined : { scale: 0.97 }}
                    transition={SPRING.pop}
                    className="spatial-focus inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 text-[11.5px] font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-55"
                    style={{
                      backgroundColor: svgSaved
                        ? "var(--cat-rest-bg)"
                        : "var(--glass-1-bg)",
                      borderTop: "1px solid var(--glass-1-spec)",
                      color: svgSaved
                        ? isLight
                          ? "#047857"
                          : "#6EE7B7"
                        : "var(--text-primary)",
                    }}
                  >
                    {svgSaved ? (
                      <CheckCircle2 size={14} strokeWidth={2.2} aria-hidden="true" />
                    ) : (
                      <FileCode2 size={14} strokeWidth={2.1} aria-hidden="true" />
                    )}
                    <span className="whitespace-nowrap">
                      {svgSaved
                        ? "SVG Saved"
                        : busyKey === svgKey
                          ? "Exporting..."
                          : "Download SVG (Vector)"}
                    </span>
                  </motion.button>
                </div>
              </article>
            );
          })}
        </div>

        {/* Print-Ready Modal Triggers */}
        <div
          className="grid grid-cols-1 gap-2.5 border-t pt-4 sm:grid-cols-2"
          style={{ borderColor: "var(--surface-hairline)" }}
        >
          <motion.button
            ref={standeeBtnRef}
            type="button"
            disabled={!activeBaseUrl}
            onClick={() => setOpenModal("a5-standee")}
            whileTap={reduced ? undefined : { scale: 0.98 }}
            transition={SPRING.pop}
            className="cta-primary spatial-focus inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full px-5 py-3 text-[13px] font-bold disabled:cursor-not-allowed disabled:opacity-55"
          >
            <Printer size={17} strokeWidth={2.1} aria-hidden="true" />
            <span>Preview &amp; Print A5 Dual-QR Standee</span>
          </motion.button>

          <motion.button
            ref={stickerBtnRef}
            type="button"
            disabled={!activeBaseUrl}
            onClick={() => setOpenModal("a4-stickers")}
            whileTap={reduced ? undefined : { scale: 0.98 }}
            transition={SPRING.pop}
            className="spatial-focus inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full px-5 py-3 text-[13px] font-bold transition-colors hover:bg-[var(--surface-hover)] disabled:cursor-not-allowed disabled:opacity-55"
            style={{
              backgroundColor: "var(--cat-rest-bg)",
              borderTop: "1px solid rgba(16, 185, 129, 0.35)",
              color: isLight ? "#047857" : "#6EE7B7",
            }}
          >
            <LayoutGrid size={17} strokeWidth={2.1} aria-hidden="true" />
            <span>Preview &amp; Print A4 Rx Pad QR Sticker Sheet</span>
          </motion.button>
        </div>
      </section>

      {/* Portal-Mounted Isolated Print Preview Modal (A5 Standee / A4 Rx Stickers) */}
      {isMounted
        ? createPortal(
            <AnimatePresence>
              {openModal ? (
                <motion.div
                  key="admin-print-portal"
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="admin-print-modal-title"
                  initial={reduced ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={reduced ? undefined : { opacity: 0 }}
                  transition={reduced ? INSTANT : { duration: 0.2, ease: EASE }}
                  className="admin-print-portal-root fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/75 p-3 backdrop-blur-md sm:p-5"
                  onClick={(event) => {
                    if (event.target === event.currentTarget) {
                      setOpenModal(null);
                    }
                  }}
                >
                  <motion.div
                    initial={reduced ? false : { opacity: 0, scale: 0.96, y: 12 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={reduced ? undefined : { opacity: 0, scale: 0.97, y: 8 }}
                    transition={reduced ? INSTANT : SPRING.entrance}
                    className={`admin-print-modal-shell glass-2 relative my-auto flex w-full flex-col gap-4 rounded-[24px] p-4 sm:p-5 ${
                      openModal === "a4-stickers"
                        ? "max-w-[780px]"
                        : "max-w-[540px]"
                    }`}
                  >
                    {/* Modal Chrome Header (hidden on print) */}
                    <div className="admin-print-no-print flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p
                          className="font-mono text-[10px] font-bold uppercase tracking-[0.14em]"
                          style={{ color: "var(--accent-primary)" }}
                        >
                          {openModal === "a5-standee"
                            ? "A5 Portrait • 148mm × 210mm"
                            : "A4 Portrait • 210mm × 297mm • 15 Labels (3×5)"}
                        </p>
                        <h3
                          id="admin-print-modal-title"
                          className="text-[16px] font-bold tracking-[-0.015em]"
                          style={{ color: "var(--text-primary)" }}
                        >
                          {openModal === "a5-standee"
                            ? "A5 Dual-QR Reception Standee"
                            : "A4 Rx Pad QR Sticker Sheet"}
                        </h3>
                        <p
                          className="mt-0.5 break-all font-mono text-[11px]"
                          style={{ color: "var(--text-tertiary)" }}
                        >
                          Encoding QRs for {activeBaseUrl}
                        </p>
                      </div>

                      <button
                        ref={closeModalBtnRef}
                        type="button"
                        onClick={() => setOpenModal(null)}
                        aria-label="Close print preview modal"
                        className="spatial-focus inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full"
                        style={{
                          backgroundColor: "var(--pill-track-bg)",
                          borderTop: "1px solid var(--pill-track-spec)",
                          color: "var(--text-primary)",
                        }}
                      >
                        <X size={18} strokeWidth={2} aria-hidden="true" />
                      </button>
                    </div>

                    {/* Scrollable Preview Surface */}
                    <div className="admin-print-scroll-tray max-h-[68vh] overflow-auto rounded-[18px] bg-slate-200/80 p-3 sm:p-5">
                      {openModal === "a5-standee" ? (
                        <article
                          id="admin-a5-standee-print"
                          style={PRINT_LIGHT_SCOPE}
                          className="mx-auto flex w-full max-w-[460px] flex-col justify-between overflow-hidden rounded-[20px] border border-slate-300 bg-white text-slate-900 shadow-[0_20px_50px_rgba(15,23,42,0.22)]"
                        >
                          {/* Top teal bar */}
                          <div
                            className="h-2.5 w-full bg-teal-700"
                            aria-hidden="true"
                          />

                          <div className="flex flex-1 flex-col justify-between gap-4 px-5 pb-4 pt-5">
                            {/* Clinic Brand Identity */}
                            <header className="flex flex-col items-center text-center">
                              <div className="mb-2.5 flex items-center justify-center">
                                <BrandMark className="h-12 w-12" />
                              </div>
                              <p className="font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-teal-700">
                                Digital Reception Desk
                              </p>
                              <h4 className="mt-1 text-[20px] font-extrabold leading-tight tracking-[-0.025em] text-slate-900">
                                {clinicLabel}
                              </h4>
                              <p className="mt-1 inline-flex items-center justify-center gap-1 text-[11px] font-semibold text-slate-600">
                                <MapPin
                                  size={12}
                                  strokeWidth={2.2}
                                  className="shrink-0 text-teal-700"
                                  aria-hidden="true"
                                />
                                <span>
                                  {profile.locationShort || profile.address}
                                </span>
                              </p>
                              {profile.doctorName ? (
                                <p className="mt-1 text-[10px] font-medium text-slate-500">
                                  {profile.doctorName}
                                  {profile.registrationNumber
                                    ? ` · Reg. ${profile.registrationNumber}`
                                    : ""}
                                </p>
                              ) : null}
                            </header>

                            {/* Two Stacked High-Scannability QR Blocks */}
                            <div className="flex flex-col gap-3.5">
                              {/* Block 1: Instant Booking & 3-Language Rate Card */}
                              <section className="grid grid-cols-1 items-center gap-3.5 rounded-2xl border border-teal-200/90 bg-teal-50/60 p-3.5 sm:grid-cols-[128px_minmax(0,1fr)]">
                                <div className="mx-auto w-[128px] shrink-0 rounded-xl border border-teal-200 bg-white p-1.5 shadow-xs">
                                  <QrVectorPreview
                                    geometry={qrGeometries.booking}
                                    label={`Booking and 3-language rate card QR code for ${clinicLabel}`}
                                    className="aspect-square w-full"
                                  />
                                </div>
                                <div className="flex min-w-0 flex-col gap-1.5 text-center sm:text-left">
                                  <span className="mx-auto w-fit rounded-full bg-teal-700 px-2.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.1em] text-white sm:mx-0">
                                    Scan 01 &bull; Book &amp; Fees
                                  </span>
                                  <h5 className="text-[14px] font-extrabold leading-snug text-slate-900">
                                    Instant Booking &amp; 3-Language Rate Card
                                  </h5>
                                  <p className="text-[11px] font-medium leading-snug text-slate-700">
                                    Book slots &amp; view transparent fees
                                  </p>
                                  <p
                                    lang="mr"
                                    className="font-devanagari text-[10.5px] font-semibold leading-snug text-teal-900"
                                  >
                                    वेळ आरक्षित करा आणि दरपत्रक पहा
                                  </p>
                                  <p
                                    lang="hi"
                                    className="font-devanagari text-[10.5px] font-semibold leading-snug text-slate-700"
                                  >
                                    अपॉइंटमेंट बुक करें और दर सूची देखें
                                  </p>
                                </div>
                              </section>

                              {/* Block 2: Share Your Feedback / Rate Us */}
                              <section className="grid grid-cols-1 items-center gap-3.5 rounded-2xl border border-slate-200 bg-slate-50/90 p-3.5 sm:grid-cols-[128px_minmax(0,1fr)]">
                                <div className="mx-auto w-[128px] shrink-0 rounded-xl border border-slate-200 bg-white p-1.5 shadow-xs">
                                  <QrVectorPreview
                                    geometry={qrGeometries.review}
                                    label={`Feedback and Google review QR code for ${clinicLabel}`}
                                    className="aspect-square w-full"
                                  />
                                </div>
                                <div className="flex min-w-0 flex-col gap-1.5 text-center sm:text-left">
                                  <span className="mx-auto w-fit rounded-full bg-slate-800 px-2.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.1em] text-white sm:mx-0">
                                    Scan 02 &bull; Feedback
                                  </span>
                                  <h5 className="text-[14px] font-extrabold leading-snug text-slate-900">
                                    Share Your Feedback / Rate Us
                                  </h5>
                                  <div
                                    className="admin-standee-stars flex items-center justify-center gap-0.5 sm:justify-start"
                                    aria-label="5 out of 5 stars"
                                  >
                                    {[0, 1, 2, 3, 4].map((idx) => (
                                      <Star
                                        key={idx}
                                        size={15}
                                        strokeWidth={1.8}
                                        className="fill-amber-400 text-amber-500"
                                        aria-hidden="true"
                                      />
                                    ))}
                                  </div>
                                  <p className="text-[11px] leading-snug text-slate-600">
                                    Loved your visit? Rate us on Google. Have a
                                    concern? Message our team privately.
                                  </p>
                                </div>
                              </section>
                            </div>

                            {/* Address & Timings Strip */}
                            <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-center">
                              <p className="text-[10.5px] font-semibold leading-snug text-slate-800">
                                {profile.address}
                              </p>
                              {profile.timings ? (
                                <p className="mt-0.5 text-[9.5px] font-medium text-slate-500">
                                  {profile.timings}
                                </p>
                              ) : null}
                            </div>
                          </div>

                          {/* Subtle Footer with Phone/WhatsApp & Software Pro Attribution */}
                          <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3 text-[10px]">
                            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono font-bold tabular-nums text-slate-800">
                              <span className="inline-flex items-center gap-1">
                                <Phone
                                  size={11}
                                  strokeWidth={2.2}
                                  className="text-teal-700"
                                  aria-hidden="true"
                                />
                                <span>{profile.phoneDisplay}</span>
                              </span>
                              {showDistinctWhatsApp ? (
                                <span className="inline-flex items-center gap-1 text-emerald-700">
                                  <MessageCircle
                                    size={11}
                                    strokeWidth={2.2}
                                    aria-hidden="true"
                                  />
                                  <span>{whatsappDisplay}</span>
                                </span>
                              ) : null}
                            </div>
                            <span className="font-mono text-[9px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                              Powered by Software Pro
                            </span>
                          </footer>
                        </article>
                      ) : (
                        <article
                          id="admin-a4-stickers-print"
                          style={PRINT_LIGHT_SCOPE}
                          className="mx-auto flex w-full min-w-[560px] max-w-[700px] flex-col justify-between overflow-hidden rounded-[16px] border border-slate-300 bg-white p-5 text-slate-900 shadow-[0_20px_50px_rgba(15,23,42,0.22)]"
                        >
                          {/* A4 Sheet Header */}
                          <header className="mb-3 flex items-center justify-between gap-3 border-b border-slate-200 pb-2.5">
                            <div className="flex min-w-0 items-center gap-2.5">
                              <BrandMark className="h-8 w-8 shrink-0" />
                              <div className="min-w-0">
                                <p className="font-mono text-[8.5px] font-bold uppercase tracking-[0.14em] text-teal-700">
                                  A4 Rx Pad QR Sticker Sheet &bull; 3 × 5 (15 Labels)
                                </p>
                                <h4 className="truncate text-[14px] font-extrabold tracking-[-0.015em] text-slate-900">
                                  {clinicLabel}
                                </h4>
                              </div>
                            </div>
                            <p className="shrink-0 text-right font-mono text-[8.5px] font-semibold uppercase tracking-[0.08em] text-slate-500">
                              Cut Along Dashed Guides
                            </p>
                          </header>

                          {/* 3x5 Grid = 15 Peel-and-Stick Labels */}
                          <div className="admin-sticker-grid grid flex-1 grid-cols-3 grid-rows-5 gap-2.5">
                            {Array.from({ length: RX_STICKER_COUNT }, (_, idx) => (
                              <div
                                key={idx}
                                className="admin-sticker-cell flex flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-slate-300 bg-white px-2 py-2.5 text-center"
                              >
                                <div className="w-[74px] shrink-0 rounded-md border border-slate-200 bg-white p-1">
                                  <QrVectorPreview
                                    geometry={qrGeometries.care}
                                    label={`Post-treatment care guide QR code for ${clinicLabel}`}
                                    className="aspect-square w-full"
                                  />
                                </div>
                                <p className="w-full truncate text-[9px] font-extrabold leading-tight text-slate-900">
                                  {clinicShortLabel}
                                </p>
                                <p className="max-w-[20ch] text-[7.5px] font-semibold leading-[1.28] text-slate-600">
                                  Scan for Post-Treatment Care Guide (English / Marathi / Hindi)
                                </p>
                              </div>
                            ))}
                          </div>

                          {/* Subtle A4 Footer */}
                          <footer className="mt-3 flex items-center justify-between gap-2 border-t border-slate-200 pt-2 text-[8.5px] font-medium text-slate-500">
                            <span className="truncate">
                              {profile.phoneDisplay} &bull; {profile.locationShort}
                            </span>
                            <span className="shrink-0 font-mono font-semibold uppercase tracking-[0.08em]">
                              Powered by Software Pro
                            </span>
                          </footer>
                        </article>
                      )}
                    </div>

                    {/* Modal Footer Actions (hidden on print) */}
                    <div className="admin-print-no-print flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <p
                        className="text-[11px]"
                        style={{ color: "var(--text-tertiary)" }}
                      >
                        Tip: In your browser print dialog, enable{" "}
                        <span className="font-semibold">Background graphics</span>{" "}
                        and select{" "}
                        <span className="font-semibold">
                          {openModal === "a5-standee" ? "A5" : "A4"}
                        </span>{" "}
                        paper size.
                      </p>

                      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center">
                        <button
                          type="button"
                          onClick={() => setOpenModal(null)}
                          className="spatial-focus inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-full px-5 text-[13px] font-semibold"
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
                          onClick={handlePrint}
                          whileTap={reduced ? undefined : { scale: 0.97 }}
                          transition={SPRING.pop}
                          className="cta-primary spatial-focus inline-flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-full px-5 text-[13px] font-bold whitespace-nowrap"
                        >
                          <Printer size={16} strokeWidth={2.1} aria-hidden="true" />
                          <span>Print / Save as PDF</span>
                        </motion.button>
                      </div>
                    </div>
                  </motion.div>
                </motion.div>
              ) : null}
            </AnimatePresence>,
            document.body,
          )
        : null}
    </>
  );
}
