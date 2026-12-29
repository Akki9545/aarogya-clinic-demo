"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  AlertCircle,
  Check,
  Clock,
  ImagePlus,
  Link2,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import Image from "next/image";
import { useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import { useClinicStore } from "@/components/ClinicStoreProvider";
import { useTheme } from "@/components/ThemeProvider";
import { STORE_LIMITS, type SmileCase } from "@/lib/clinicStore";
import {
  compressUploadedImage,
  estimateDataUrlBytes,
  formatByteSize,
  getDataUrlFormatLabel,
  validatePastedSmileImageUrl,
} from "@/lib/imageCompress";
import { EASE, INSTANT, SPRING } from "@/lib/motion";
import {
  MAX_SMILE_CASES,
  SMILE_CATEGORIES,
  isTrustedDemoSmileImage,
} from "@/lib/smileGallery";

type ImageInputMode = "upload" | "url";

interface ImageFieldState {
  value: string;
  mode: ImageInputMode;
  urlDraft: string;
  compressedBytes: number | null;
  originalBytes: number | null;
  isCompressing: boolean;
  error: string | null;
}

function createEmptyImageField(initialValue = ""): ImageFieldState {
  const isCustomUrl =
    initialValue.startsWith("https://") && !isTrustedDemoSmileImage(initialValue);
  return {
    value: initialValue,
    mode: isCustomUrl ? "url" : "upload",
    urlDraft: isCustomUrl ? initialValue : "",
    compressedBytes: initialValue.startsWith("data:")
      ? estimateDataUrlBytes(initialValue)
      : null,
    originalBytes: null,
    isCompressing: false,
    error: null,
  };
}

interface ImageSlotFieldProps {
  idPrefix: string;
  label: string;
  field: ImageFieldState;
  onChange: (next: ImageFieldState) => void;
  isLight: boolean;
}

/**
 * Dual-mode image picker (Upload File with Canvas compression OR Paste URL)
 * used for both Before and After photos inside the Smile Gallery editor.
 */
function ImageSlotField({
  idPrefix,
  label,
  field,
  onChange,
  isLight,
}: ImageSlotFieldProps) {
  const roseHex = isLight ? "#E11D48" : "#FB7185";
  const emeraldHex = isLight ? "#047857" : "#6EE7B7";

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // Reset input value so re-selecting the same file still fires onChange.
    event.target.value = "";
    if (!file) return;

    onChange({
      ...field,
      mode: "upload",
      isCompressing: true,
      error: null,
    });

    try {
      const compressed = await compressUploadedImage(file);
      onChange({
        ...field,
        mode: "upload",
        value: compressed,
        urlDraft: "",
        originalBytes: file.size,
        compressedBytes: estimateDataUrlBytes(compressed),
        isCompressing: false,
        error: null,
      });
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Could not compress this image file.";
      onChange({
        ...field,
        isCompressing: false,
        error: message,
      });
    }
  };

  const handleUrlChange = (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) {
      onChange({
        ...field,
        mode: "url",
        urlDraft: raw,
        value: "",
        compressedBytes: null,
        originalBytes: null,
        error: null,
      });
      return;
    }

    const validationError = validatePastedSmileImageUrl(trimmed);
    onChange({
      ...field,
      mode: "url",
      urlDraft: raw,
      value: validationError ? "" : trimmed,
      compressedBytes:
        !validationError && trimmed.startsWith("data:")
          ? estimateDataUrlBytes(trimmed)
          : null,
      originalBytes: null,
      error: validationError,
    });
  };

  const formatLabel = field.value ? getDataUrlFormatLabel(field.value) : null;
  const sizeBadge =
    field.value && field.compressedBytes !== null
      ? `${formatByteSize(field.compressedBytes)} ${formatLabel ?? ""}`
      : formatLabel;

  return (
    <div
      className="flex min-w-0 flex-col gap-3 rounded-[16px] p-3.5"
      style={{
        backgroundColor: "var(--surface-inset-bg)",
        borderTop: "1px solid var(--surface-hairline)",
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span
          className="text-xs font-bold uppercase tracking-[0.06em]"
          style={{ color: "var(--text-primary)" }}
        >
          {label}
        </span>
        {sizeBadge ? (
          <span
            className="rounded-full px-2 py-0.5 font-mono text-[10px] font-bold tabular-nums"
            style={{
              backgroundColor: "var(--cat-rest-bg)",
              color: emeraldHex,
            }}
          >
            {sizeBadge}
          </span>
        ) : null}
      </div>

      {/* Mode Switch: Upload File vs Paste URL */}
      <div
        role="radiogroup"
        aria-label={`${label} source type`}
        className="grid grid-cols-2 gap-1 rounded-xl p-1"
        style={{ backgroundColor: "var(--pill-track-bg)" }}
      >
        <button
          type="button"
          role="radio"
          aria-checked={field.mode === "upload"}
          onClick={() => onChange({ ...field, mode: "upload", error: null })}
          className="spatial-focus inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 text-[11px] font-bold transition-colors"
          style={
            field.mode === "upload"
              ? { background: "var(--grad-brand)", color: "#FFFFFF" }
              : { color: "var(--text-secondary)" }
          }
        >
          <Upload size={13} strokeWidth={2.2} aria-hidden="true" />
          <span>Upload File</span>
        </button>
        <button
          type="button"
          role="radio"
          aria-checked={field.mode === "url"}
          onClick={() => onChange({ ...field, mode: "url", error: null })}
          className="spatial-focus inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 text-[11px] font-bold transition-colors"
          style={
            field.mode === "url"
              ? { background: "var(--grad-brand)", color: "#FFFFFF" }
              : { color: "var(--text-secondary)" }
          }
        >
          <Link2 size={13} strokeWidth={2.2} aria-hidden="true" />
          <span>Paste URL</span>
        </button>
      </div>

      {field.mode === "upload" ? (
        <div className="flex flex-col gap-2">
          <label
            htmlFor={`${idPrefix}-file`}
            className="spatial-focus inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl px-3 text-xs font-semibold transition-colors hover:bg-[var(--surface-hover)]"
            style={{
              backgroundColor: "var(--glass-1-bg)",
              borderTop: "1px solid var(--glass-1-spec)",
              color: "var(--text-primary)",
            }}
          >
            <ImagePlus
              size={15}
              strokeWidth={2.1}
              style={{ color: "var(--accent-primary)" }}
              aria-hidden="true"
            />
            <span>
              {field.isCompressing
                ? "Compressing photo..."
                : "Upload JPG / PNG / WebP (max 10 MB)"}
            </span>
          </label>
          <input
            id={`${idPrefix}-file`}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            className="sr-only"
          />
          {field.originalBytes !== null && field.compressedBytes !== null ? (
            <p
              className="font-mono text-[10px] font-semibold tabular-nums"
              style={{ color: emeraldHex }}
            >
              Compressed {formatByteSize(field.originalBytes)} &rarr;{" "}
              {formatByteSize(field.compressedBytes)} ({formatLabel}, max 900px)
            </p>
          ) : (
            <p
              className="text-[11px]"
              style={{ color: "var(--text-tertiary)" }}
            >
              Auto-resized to 900px wide &amp; encoded at 0.72 quality in your
              browser.
            </p>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor={`${idPrefix}-url`}
            className="sr-only"
          >
            {label} URL
          </label>
          <input
            id={`${idPrefix}-url`}
            type="url"
            inputMode="url"
            value={field.urlDraft}
            onChange={(event) => handleUrlChange(event.target.value)}
            placeholder="https://... or data:image/webp;base64,..."
            className="spatial-focus min-h-11 w-full rounded-xl px-3 font-mono text-xs"
            style={{
              backgroundColor: "var(--glass-1-bg)",
              borderTop: "1px solid var(--glass-1-spec)",
              color: "var(--text-primary)",
            }}
          />
          <p className="text-[11px]" style={{ color: "var(--text-tertiary)" }}>
            Accepts secure https:// links or base64 JPEG/PNG/WebP data URIs.
          </p>
        </div>
      )}

      {field.error ? (
        <p
          role="alert"
          className="flex items-start gap-1.5 text-xs font-medium"
          style={{ color: roseHex }}
        >
          <AlertCircle
            size={14}
            strokeWidth={2.2}
            className="mt-0.5 shrink-0"
            aria-hidden="true"
          />
          <span>{field.error}</span>
        </p>
      ) : null}

      {/* Live Preview */}
      {field.value ? (
        <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl">
          <Image
            src={field.value}
            alt={`${label} preview`}
            fill
            unoptimized
            sizes="(max-width: 1024px) 100vw, 45vw"
            className="object-cover"
          />
          <button
            type="button"
            onClick={() =>
              onChange({
                value: "",
                mode: field.mode,
                urlDraft: "",
                compressedBytes: null,
                originalBytes: null,
                isCompressing: false,
                error: null,
              })
            }
            aria-label={`Remove ${label}`}
            className="spatial-focus absolute right-2 top-2 inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full text-white backdrop-blur-md"
            style={{ backgroundColor: "rgba(15, 23, 42, 0.72)" }}
          >
            <X size={16} strokeWidth={2.2} aria-hidden="true" />
          </button>
        </div>
      ) : null}
    </div>
  );
}

/**
 * Admin Smile Gallery Manager tab: toggle visibility on `/`, inspect existing
 * Before/After cases, upload compressed local photos (or paste validated URLs),
 * edit cases inline, and enforce the 6-case local storage cap.
 */
export function AdminSmileGalleryTab() {
  const { isLight } = useTheme();
  const {
    smileGalleryEnabled,
    smileCases,
    addSmileCase,
    updateSmileCase,
    deleteSmileCase,
    toggleSmileGallery,
  } = useClinicStore();
  const reduced = useReducedMotion() === true;

  const [formOpen, setFormOpen] = useState<boolean>(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [title, setTitle] = useState<string>("");
  const [category, setCategory] = useState<string>(SMILE_CATEGORIES[0]);
  const [durationLabel, setDurationLabel] = useState<string>("2 Visits");
  const [clinicalNote, setClinicalNote] = useState<string>("");
  const [beforeField, setBeforeField] = useState<ImageFieldState>(() =>
    createEmptyImageField(),
  );
  const [afterField, setAfterField] = useState<ImageFieldState>(() =>
    createEmptyImageField(),
  );
  const [formError, setFormError] = useState<string | null>(null);

  const totalStorageBytes = useMemo(() => {
    let total = 0;
    for (const item of smileCases) {
      if (item.beforeImage.startsWith("data:")) {
        total += estimateDataUrlBytes(item.beforeImage);
      }
      if (item.afterImage.startsWith("data:")) {
        total += estimateDataUrlBytes(item.afterImage);
      }
    }
    return total;
  }, [smileCases]);

  const atLimit = smileCases.length >= MAX_SMILE_CASES;

  const categoryChoices = useMemo(() => {
    const base = new Set<string>(SMILE_CATEGORIES);
    if (category.trim()) base.add(category.trim());
    return Array.from(base);
  }, [category]);

  const openAddForm = () => {
    if (atLimit) return;
    setEditingId(null);
    setTitle("");
    setCategory(SMILE_CATEGORIES[0]);
    setDurationLabel("2 Visits");
    setClinicalNote("");
    setBeforeField(createEmptyImageField());
    setAfterField(createEmptyImageField());
    setFormError(null);
    setFormOpen(true);
  };

  const openEditForm = (item: SmileCase) => {
    setEditingId(item.id);
    setTitle(item.title);
    setCategory(item.treatmentCategory);
    setDurationLabel(item.durationLabel);
    setClinicalNote(item.clinicalNote);
    setBeforeField(createEmptyImageField(item.beforeImage));
    setAfterField(createEmptyImageField(item.afterImage));
    setFormError(null);
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingId(null);
    setFormError(null);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleanTitle = title.trim();
    const cleanDuration = durationLabel.trim();

    if (beforeField.isCompressing || afterField.isCompressing) {
      setFormError("Please wait for image compression to finish before saving.");
      return;
    }
    if (!cleanTitle) {
      setFormError("Enter a concise clinical case title.");
      return;
    }
    if (!cleanDuration) {
      setFormError("Enter a duration label such as \"2 Visits\" or \"6 Months\".");
      return;
    }
    if (!beforeField.value) {
      setFormError("Upload or paste a valid Before image.");
      return;
    }
    if (!afterField.value) {
      setFormError("Upload or paste a valid After image.");
      return;
    }

    const bothDemoSvgs =
      isTrustedDemoSmileImage(beforeField.value) &&
      isTrustedDemoSmileImage(afterField.value);

    if (editingId) {
      updateSmileCase(editingId, {
        title: cleanTitle,
        treatmentCategory: category,
        durationLabel: cleanDuration,
        clinicalNote: clinicalNote.trim(),
        beforeImage: beforeField.value,
        afterImage: afterField.value,
        isDemoCase: bothDemoSvgs,
      });
      closeForm();
      return;
    }

    if (atLimit) {
      setFormError(`Maximum ${MAX_SMILE_CASES} cases reached.`);
      return;
    }

    const created = addSmileCase({
      title: cleanTitle,
      treatmentCategory: category,
      durationLabel: cleanDuration,
      clinicalNote: clinicalNote.trim(),
      beforeImage: beforeField.value,
      afterImage: afterField.value,
      isDemoCase: bothDemoSvgs,
    });

    if (!created) {
      setFormError("Could not save case. Verify both images are valid.");
      return;
    }

    closeForm();
  };

  const inputStyle = {
    backgroundColor: "var(--surface-inset-bg)",
    borderTop: "1px solid var(--glass-1-spec)",
    boxShadow: "var(--surface-inset-shadow)",
    color: "var(--text-primary)",
  };
  const emeraldHex = isLight ? "#047857" : "#6EE7B7";
  const amberHex = isLight ? "#B45309" : "#FCD34D";
  const roseHex = isLight ? "#E11D48" : "#FB7185";

  return (
    <div className="flex flex-col gap-5">
      {/* Top Visibility Toggle + Add CTA */}
      <div className="glass-1 flex flex-col gap-4 rounded-[22px] p-4 sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center justify-between gap-3 sm:justify-start">
            <div className="min-w-0">
              <label
                htmlFor="smile-gallery-toggle"
                className="block cursor-pointer text-[15px] font-bold tracking-[-0.01em]"
                style={{ color: "var(--text-primary)" }}
              >
                Show Before/After Gallery on Website
              </label>
              <p
                className="mt-0.5 text-xs"
                style={{ color: "var(--text-secondary)" }}
              >
                {smileCases.length} / {MAX_SMILE_CASES} cases stored &bull;{" "}
                {formatByteSize(totalStorageBytes)} embedded media
              </p>
            </div>

            <button
              id="smile-gallery-toggle"
              type="button"
              role="switch"
              aria-checked={smileGalleryEnabled}
              onClick={() => toggleSmileGallery()}
              className="spatial-focus relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full transition-colors"
              style={{
                background: smileGalleryEnabled
                  ? "var(--grad-emerald)"
                  : "var(--pill-track-bg)",
              }}
            >
              <motion.span
                aria-hidden="true"
                className="absolute h-5 w-5 rounded-full bg-white shadow-md"
                animate={{ x: smileGalleryEnabled ? 24 : 4 }}
                transition={reduced ? INSTANT : SPRING.entrance}
              />
            </button>
          </div>

          <motion.button
            type="button"
            disabled={atLimit && !formOpen}
            onClick={() => (formOpen ? closeForm() : openAddForm())}
            whileTap={reduced || (atLimit && !formOpen) ? undefined : { scale: 0.97 }}
            transition={SPRING.pop}
            className="cta-primary spatial-focus inline-flex min-h-11 w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full px-5 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-45 sm:w-auto sm:text-[13px]"
          >
            {formOpen ? (
              <>
                <X size={16} strokeWidth={2.2} aria-hidden="true" />
                <span>Close Form</span>
              </>
            ) : (
              <>
                <Plus size={16} strokeWidth={2.2} aria-hidden="true" />
                <span>+ Add Case</span>
              </>
            )}
          </motion.button>
        </div>

        {atLimit && !formOpen ? (
          <p className="text-xs font-medium" style={{ color: amberHex }}>
            Maximum {MAX_SMILE_CASES} cases reached. Edit or delete a case to
            add another.
          </p>
        ) : null}
      </div>

      {/* Add / Edit Case Form */}
      <AnimatePresence initial={false}>
        {formOpen ? (
          <motion.form
            key={editingId ?? "new-smile-case"}
            onSubmit={handleSubmit}
            noValidate
            initial={reduced ? false : { opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? undefined : { opacity: 0, y: -8 }}
            transition={reduced ? INSTANT : { duration: 0.2, ease: EASE }}
            className="glass-1 flex flex-col gap-4 rounded-[22px] p-4 sm:p-6"
          >
            <div className="flex items-center justify-between gap-2">
              <h2
                className="text-[16px] font-bold tracking-[-0.01em]"
                style={{ color: "var(--text-primary)" }}
              >
                {editingId ? "Edit Smile Gallery Case" : "Add Smile Gallery Case"}
              </h2>
              <span
                className="rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.06em]"
                style={{
                  backgroundColor: "var(--cat-diag-bg)",
                  color: "var(--cat-diag-text)",
                }}
              >
                Max {MAX_SMILE_CASES}
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              <div className="flex flex-col gap-1.5 sm:col-span-2 lg:col-span-1">
                <label
                  htmlFor="smile-title"
                  className="text-xs font-semibold"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Case Title *
                </label>
                <input
                  id="smile-title"
                  type="text"
                  maxLength={STORE_LIMITS.smileTitle}
                  value={title}
                  onChange={(event) => {
                    setTitle(event.target.value);
                    if (formError) setFormError(null);
                  }}
                  placeholder="e.g. Upper Ceramic Veneers"
                  className="spatial-focus min-h-11 rounded-[14px] px-3.5 text-sm"
                  style={inputStyle}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="smile-category"
                  className="text-xs font-semibold"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Treatment Category
                </label>
                <select
                  id="smile-category"
                  value={category}
                  onChange={(event) => setCategory(event.target.value)}
                  className="spatial-focus min-h-11 rounded-[14px] px-3.5 text-sm"
                  style={inputStyle}
                >
                  {categoryChoices.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="smile-duration"
                  className="text-xs font-semibold"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Duration *
                </label>
                <input
                  id="smile-duration"
                  type="text"
                  maxLength={STORE_LIMITS.smileDuration}
                  value={durationLabel}
                  onChange={(event) => {
                    setDurationLabel(event.target.value);
                    if (formError) setFormError(null);
                  }}
                  placeholder="e.g. 2 Visits"
                  className="spatial-focus min-h-11 rounded-[14px] px-3.5 text-sm"
                  style={inputStyle}
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="smile-note"
                  className="text-xs font-semibold"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Clinical Note (Plain Text)
                </label>
                <span
                  className="font-mono text-[10px] tabular-nums"
                  style={{ color: "var(--text-tertiary)" }}
                >
                  {clinicalNote.length} / {STORE_LIMITS.smileNote}
                </span>
              </div>
              <textarea
                id="smile-note"
                rows={3}
                maxLength={STORE_LIMITS.smileNote}
                value={clinicalNote}
                onChange={(event) => setClinicalNote(event.target.value)}
                placeholder="Brief clinical summary of diagnosis, procedure, and outcome."
                className="spatial-focus w-full resize-y rounded-[14px] px-3.5 py-2.5 text-sm"
                style={inputStyle}
              />
            </div>

            {/* Before & After Dual Image Pickers */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <ImageSlotField
                idPrefix="smile-before"
                label="Before Image"
                field={beforeField}
                onChange={setBeforeField}
                isLight={isLight}
              />
              <ImageSlotField
                idPrefix="smile-after"
                label="After Image"
                field={afterField}
                onChange={setAfterField}
                isLight={isLight}
              />
            </div>

            {formError ? (
              <p
                role="alert"
                className="flex items-center gap-1.5 text-xs font-semibold"
                style={{ color: roseHex }}
              >
                <AlertCircle size={14} strokeWidth={2.2} aria-hidden="true" />
                <span>{formError}</span>
              </p>
            ) : null}

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={closeForm}
                className="spatial-focus inline-flex min-h-11 cursor-pointer items-center justify-center rounded-full px-5 text-xs font-semibold"
                style={{
                  backgroundColor: "var(--surface-inset-bg)",
                  color: "var(--text-secondary)",
                }}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={beforeField.isCompressing || afterField.isCompressing}
                className="cta-whatsapp spatial-focus inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-full px-5 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Check size={15} strokeWidth={2.4} aria-hidden="true" />
                <span>{editingId ? "Save Changes" : "Save Case"}</span>
              </button>
            </div>
          </motion.form>
        ) : null}
      </AnimatePresence>

      {/* Existing Cases Grid */}
      {smileCases.length === 0 ? (
        <div
          className="glass-1 rounded-[22px] p-8 text-center text-sm"
          style={{ color: "var(--text-secondary)" }}
        >
          No Smile Gallery cases saved yet. Tap &ldquo;+ Add Case&rdquo; to
          showcase a Before/After transformation on your website.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {smileCases.map((item) => {
            const isConfirming = confirmDeleteId === item.id;
            return (
              <article
                key={item.id}
                className="glass-1 flex flex-col gap-3.5 rounded-[22px] p-4"
              >
                {/* Side-by-side Before / After thumbnails */}
                <div className="grid grid-cols-2 gap-1.5">
                  <div className="relative aspect-[16/10] overflow-hidden rounded-[12px]">
                    <Image
                      src={item.beforeImage}
                      alt={`${item.title} Before`}
                      fill
                      unoptimized
                      sizes="(max-width: 768px) 45vw, 18vw"
                      className="object-cover"
                    />
                    <span
                      className="absolute bottom-1.5 left-1.5 rounded-full px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.06em] text-white"
                      style={{ backgroundColor: "rgba(15, 23, 42, 0.76)" }}
                    >
                      Before
                    </span>
                  </div>
                  <div className="relative aspect-[16/10] overflow-hidden rounded-[12px]">
                    <Image
                      src={item.afterImage}
                      alt={`${item.title} After`}
                      fill
                      unoptimized
                      sizes="(max-width: 768px) 45vw, 18vw"
                      className="object-cover"
                    />
                    <span
                      className="absolute bottom-1.5 right-1.5 rounded-full px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.06em] text-white"
                      style={{
                        background:
                          "linear-gradient(135deg, rgba(16,185,129,0.88) 0%, rgba(14,165,233,0.88) 100%)",
                      }}
                    >
                      After
                    </span>
                  </div>
                </div>

                {/* Metadata */}
                <div className="flex flex-1 flex-col gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className="rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.05em]"
                      style={{
                        backgroundColor: "var(--cat-imp-bg)",
                        color: "var(--cat-imp-text)",
                      }}
                    >
                      {item.treatmentCategory}
                    </span>
                    <span
                      className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold"
                      style={{
                        backgroundColor: "var(--cat-diag-bg)",
                        color: "var(--cat-diag-text)",
                      }}
                    >
                      <Clock size={10} strokeWidth={2.3} aria-hidden="true" />
                      {item.durationLabel}
                    </span>
                    {item.isDemoCase ? (
                      <span
                        className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.05em]"
                        style={{
                          backgroundColor: isLight
                            ? "rgba(245, 158, 11, 0.14)"
                            : "rgba(245, 158, 11, 0.18)",
                          color: amberHex,
                        }}
                      >
                        <Sparkles size={10} strokeWidth={2.2} aria-hidden="true" />
                        Demo Case
                      </span>
                    ) : (
                      <span
                        className="rounded-full px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.05em]"
                        style={{
                          backgroundColor: "var(--cat-rest-bg)",
                          color: emeraldHex,
                        }}
                      >
                        Clinic Photo
                      </span>
                    )}
                  </div>

                  <h3
                    className="text-[15px] font-bold leading-snug tracking-[-0.01em]"
                    style={{ color: "var(--text-primary)" }}
                  >
                    {item.title}
                  </h3>

                  {item.clinicalNote ? (
                    <p
                      className="line-clamp-3 text-xs leading-relaxed"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      {item.clinicalNote}
                    </p>
                  ) : null}
                </div>

                {/* Actions */}
                <div
                  className="flex items-center justify-between gap-2 border-t pt-3"
                  style={{ borderColor: "var(--surface-hairline)" }}
                >
                  <button
                    type="button"
                    onClick={() => openEditForm(item)}
                    className="spatial-focus inline-flex min-h-11 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full px-4 text-xs font-semibold transition-colors hover:bg-[var(--surface-hover)]"
                    style={{
                      backgroundColor: "var(--surface-inset-bg)",
                      color: "var(--text-primary)",
                    }}
                  >
                    <Pencil size={14} strokeWidth={2.1} aria-hidden="true" />
                    <span>Edit</span>
                  </button>

                  {isConfirming ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          deleteSmileCase(item.id);
                          setConfirmDeleteId(null);
                          if (editingId === item.id) closeForm();
                        }}
                        className="spatial-focus inline-flex min-h-11 cursor-pointer items-center rounded-full px-3.5 text-xs font-bold text-white"
                        style={{
                          background:
                            "linear-gradient(135deg, #F43F5E 0%, #E11D48 100%)",
                        }}
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="spatial-focus inline-flex min-h-11 cursor-pointer items-center rounded-full px-3 text-xs font-semibold"
                        style={{
                          backgroundColor: "var(--surface-inset-bg)",
                          color: "var(--text-secondary)",
                        }}
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(item.id)}
                      aria-label={`Delete case ${item.title}`}
                      className="spatial-focus inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors hover:bg-rose-500/15"
                      style={{
                        backgroundColor: "var(--surface-inset-bg)",
                        color: roseHex,
                      }}
                    >
                      <Trash2 size={15} strokeWidth={2} aria-hidden="true" />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
