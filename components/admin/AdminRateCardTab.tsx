"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  AlertCircle,
  Check,
  Eye,
  EyeOff,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";
import { useClinicStore } from "@/components/ClinicStoreProvider";
import { useTheme } from "@/components/ThemeProvider";
import {
  STORE_LIMITS,
  getNextProcedureCode,
} from "@/lib/clinicStore";
import { EASE, INSTANT, SPRING } from "@/lib/motion";
import {
  RATE_CATEGORIES,
  formatFeeINR,
  type RateCategory,
} from "@/lib/rates";

type ProcCat = Exclude<RateCategory, "all">;

const CATEGORY_LABELS: Record<RateCategory, string> = {
  all: "All",
  diagnostics: "Diagnostics",
  restorative: "Restorative",
  implants: "Implants",
};

/**
 * Admin Rate Card Manager (EN / MR / HI): inline editing for INR starting
 * fees, localized procedure titles, visibility toggles, adding new items,
 * and two-step deletion. Changes sync immediately to `/` and the QR Standee.
 */
export function AdminRateCardTab() {
  const { isLight } = useTheme();
  const {
    procedures,
    updateProcedure,
    toggleProcedureVisibility,
    addProcedure,
    deleteProcedure,
  } = useClinicStore();
  const reduced = useReducedMotion() === true;

  const [categoryFilter, setCategoryFilter] = useState<RateCategory>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [showAddForm, setShowAddForm] = useState<boolean>(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [newCategory, setNewCategory] = useState<ProcCat>("restorative");
  const [newFee, setNewFee] = useState<string>("1800");
  const [newTitleEn, setNewTitleEn] = useState<string>("");
  const [newTitleMr, setNewTitleMr] = useState<string>("");
  const [newTitleHi, setNewTitleHi] = useState<string>("");
  const [newNoteEn, setNewNoteEn] = useState<string>("");
  const [formError, setFormError] = useState<string | null>(null);

  const visibleCount = useMemo(
    () => procedures.filter((proc) => proc.visible).length,
    [procedures],
  );

  const filteredProcedures = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return procedures.filter((proc) => {
      if (categoryFilter !== "all" && proc.category !== categoryFilter) {
        return false;
      }
      if (!query) return true;
      return (
        proc.code.toLowerCase().includes(query) ||
        proc.title.en.toLowerCase().includes(query) ||
        proc.title.mr.toLowerCase().includes(query) ||
        proc.title.hi.toLowerCase().includes(query)
      );
    });
  }, [procedures, categoryFilter, searchQuery]);

  const handleAddSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const en = newTitleEn.trim();
    const parsedFee = Number.parseInt(newFee, 10);

    if (!en) {
      setFormError("Please enter an English procedure title.");
      return;
    }
    if (
      !Number.isFinite(parsedFee) ||
      parsedFee < 0 ||
      parsedFee > STORE_LIMITS.maxFee
    ) {
      setFormError(
        `Enter a valid fee between 0 and ${formatFeeINR(STORE_LIMITS.maxFee)}.`,
      );
      return;
    }

    addProcedure({
      code: getNextProcedureCode(procedures),
      category: newCategory,
      startingFee: parsedFee,
      title: {
        en,
        mr: newTitleMr.trim() || en,
        hi: newTitleHi.trim() || en,
      },
      note: {
        en: newNoteEn.trim() || "Clinical examination and personalized plan",
        mr: "संपूर्ण तपासणी व वैयक्तिक उपचार आराखडा",
        hi: "संपूर्ण जांच और व्यक्तिगत उपचार योजना",
      },
      visible: true,
    });

    setNewTitleEn("");
    setNewTitleMr("");
    setNewTitleHi("");
    setNewNoteEn("");
    setNewFee("1800");
    setFormError(null);
    setShowAddForm(false);
    setCategoryFilter("all");
  };

  const inputStyle = {
    backgroundColor: "var(--surface-inset-bg)",
    borderTop: "1px solid var(--glass-1-spec)",
    boxShadow: "var(--surface-inset-shadow)",
    color: "var(--text-primary)",
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Header Controls */}
      <div className="glass-1 flex flex-col gap-3.5 rounded-[22px] p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2
              className="text-[16px] font-bold tracking-[-0.01em]"
              style={{ color: "var(--text-primary)" }}
            >
              Tri-Lingual Rate Card (EN / मराठी / हिंदी)
            </h2>
            <p
              className="mt-0.5 text-xs"
              style={{ color: "var(--text-secondary)" }}
            >
              {visibleCount} of {procedures.length} procedures visible on the
              website rate card and Reception QR Standee.
            </p>
          </div>

          <motion.button
            type="button"
            onClick={() => {
              setShowAddForm((prev) => !prev);
              setFormError(null);
            }}
            whileTap={reduced ? undefined : { scale: 0.97 }}
            transition={SPRING.pop}
            className="cta-primary spatial-focus inline-flex min-h-11 w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full px-5 text-xs font-bold sm:w-auto sm:text-[13px]"
          >
            {showAddForm ? (
              <>
                <X size={16} strokeWidth={2.2} aria-hidden="true" />
                <span>Close Form</span>
              </>
            ) : (
              <>
                <Plus size={16} strokeWidth={2.2} aria-hidden="true" />
                <span>Add Procedure</span>
              </>
            )}
          </motion.button>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {RATE_CATEGORIES.map((cat) => {
              const active = categoryFilter === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className="spatial-focus inline-flex min-h-11 cursor-pointer items-center rounded-full px-3.5 text-xs font-semibold transition-colors"
                  style={
                    active
                      ? {
                          background: "var(--grad-brand)",
                          color: "#FFFFFF",
                        }
                      : {
                          backgroundColor: "var(--surface-inset-bg)",
                          color: "var(--text-secondary)",
                        }
                  }
                >
                  {CATEGORY_LABELS[cat]}
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-[240px]">
            <Search
              size={15}
              strokeWidth={2}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2"
              style={{ color: "var(--text-tertiary)" }}
              aria-hidden="true"
            />
            <input
              type="search"
              maxLength={STORE_LIMITS.procedureTitle}
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search EN / मराठी / हिंदी"
              aria-label="Search procedures"
              className="spatial-focus min-h-11 w-full rounded-full pl-9 pr-3.5 text-xs"
              style={inputStyle}
            />
          </div>
        </div>
      </div>

      {/* Add New Procedure Form */}
      <AnimatePresence initial={false}>
        {showAddForm ? (
          <motion.form
            key="add-proc-form"
            onSubmit={handleAddSubmit}
            initial={reduced ? false : { opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? undefined : { opacity: 0, y: -8 }}
            transition={reduced ? INSTANT : { duration: 0.2, ease: EASE }}
            className="glass-1 flex flex-col gap-4 rounded-[22px] p-4 sm:p-6"
          >
            <div className="flex items-center justify-between gap-2">
              <h3
                className="text-[15px] font-bold"
                style={{ color: "var(--text-primary)" }}
              >
                Add New Procedure (Code #{getNextProcedureCode(procedures)})
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="proc-new-cat"
                  className="text-xs font-semibold"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Category
                </label>
                <select
                  id="proc-new-cat"
                  value={newCategory}
                  onChange={(event) =>
                    setNewCategory(event.target.value as ProcCat)
                  }
                  className="spatial-focus min-h-11 rounded-[14px] px-3.5 text-sm"
                  style={inputStyle}
                >
                  <option value="diagnostics">Diagnostics</option>
                  <option value="restorative">Restorative</option>
                  <option value="implants">Implants</option>
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="proc-new-fee"
                  className="text-xs font-semibold"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Starting Fee (INR) *
                </label>
                <input
                  id="proc-new-fee"
                  type="number"
                  min={0}
                  max={STORE_LIMITS.maxFee}
                  step={50}
                  value={newFee}
                  onChange={(event) => setNewFee(event.target.value)}
                  className="spatial-focus min-h-11 rounded-[14px] px-3.5 font-mono text-sm tabular-nums"
                  style={inputStyle}
                />
              </div>

              <div className="flex flex-col gap-1.5 sm:col-span-2 lg:col-span-1">
                <label
                  htmlFor="proc-new-note"
                  className="text-xs font-semibold"
                  style={{ color: "var(--text-secondary)" }}
                >
                  Short Note (EN)
                </label>
                <input
                  id="proc-new-note"
                  type="text"
                  maxLength={STORE_LIMITS.procedureNote}
                  value={newNoteEn}
                  onChange={(event) => setNewNoteEn(event.target.value)}
                  placeholder="Optional scope detail"
                  className="spatial-focus min-h-11 rounded-[14px] px-3.5 text-sm"
                  style={inputStyle}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="proc-new-en"
                  className="text-xs font-semibold"
                  style={{ color: "var(--text-secondary)" }}
                >
                  English Title *
                </label>
                <input
                  id="proc-new-en"
                  type="text"
                  maxLength={STORE_LIMITS.procedureTitle}
                  value={newTitleEn}
                  onChange={(event) => {
                    setNewTitleEn(event.target.value);
                    if (formError) setFormError(null);
                  }}
                  placeholder="e.g. Teeth Whitening"
                  className="spatial-focus min-h-11 rounded-[14px] px-3.5 text-sm"
                  style={inputStyle}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="proc-new-mr"
                  className="font-devanagari text-xs font-semibold"
                  style={{ color: "var(--text-secondary)" }}
                >
                  मराठी नाव (Optional)
                </label>
                <input
                  id="proc-new-mr"
                  type="text"
                  maxLength={STORE_LIMITS.procedureTitle}
                  value={newTitleMr}
                  onChange={(event) => setNewTitleMr(event.target.value)}
                  placeholder="e.g. दात पांढरे करणे"
                  className="font-devanagari spatial-focus min-h-11 rounded-[14px] px-3.5 text-sm"
                  style={inputStyle}
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="proc-new-hi"
                  className="font-devanagari text-xs font-semibold"
                  style={{ color: "var(--text-secondary)" }}
                >
                  हिंदी नाम (Optional)
                </label>
                <input
                  id="proc-new-hi"
                  type="text"
                  maxLength={STORE_LIMITS.procedureTitle}
                  value={newTitleHi}
                  onChange={(event) => setNewTitleHi(event.target.value)}
                  placeholder="e.g. दांत सफेद करना"
                  className="font-devanagari spatial-focus min-h-11 rounded-[14px] px-3.5 text-sm"
                  style={inputStyle}
                />
              </div>
            </div>

            {formError ? (
              <p
                role="alert"
                className="flex items-center gap-1.5 text-xs font-semibold"
                style={{ color: isLight ? "#E11D48" : "#FB7185" }}
              >
                <AlertCircle size={14} strokeWidth={2.2} aria-hidden="true" />
                <span>{formError}</span>
              </p>
            ) : null}

            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => {
                  setShowAddForm(false);
                  setFormError(null);
                }}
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
                className="cta-whatsapp spatial-focus inline-flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-full px-5 text-xs font-bold"
              >
                <Check size={15} strokeWidth={2.4} aria-hidden="true" />
                <span>Add to Rate Card</span>
              </button>
            </div>
          </motion.form>
        ) : null}
      </AnimatePresence>

      {/* Inline Editable Procedure Cards */}
      <div className="flex flex-col gap-3">
        {filteredProcedures.length === 0 ? (
          <div
            className="glass-1 rounded-[22px] p-8 text-center text-sm"
            style={{ color: "var(--text-secondary)" }}
          >
            No procedures match the current filter.
          </div>
        ) : (
          filteredProcedures.map((proc) => {
            const isConfirming = confirmDeleteId === proc.id;
            const catStyle =
              proc.category === "diagnostics"
                ? { bg: "var(--cat-diag-bg)", text: "var(--cat-diag-text)" }
                : proc.category === "restorative"
                  ? { bg: "var(--cat-rest-bg)", text: "var(--cat-rest-text)" }
                  : { bg: "var(--cat-imp-bg)", text: "var(--cat-imp-text)" };

            return (
              <article
                key={proc.id}
                className={`glass-1 flex flex-col gap-4 rounded-[22px] p-4 transition-opacity sm:p-5 ${
                  proc.visible ? "" : "opacity-70"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2">
                    <span
                      className="inline-flex h-8 min-w-9 items-center justify-center rounded-lg px-2 font-mono text-xs font-bold tabular-nums"
                      style={{
                        backgroundColor: catStyle.bg,
                        color: catStyle.text,
                      }}
                    >
                      {proc.code}
                    </span>
                    <select
                      aria-label={`Category for ${proc.title.en}`}
                      value={proc.category}
                      onChange={(event) =>
                        updateProcedure(proc.id, {
                          category: event.target.value as ProcCat,
                        })
                      }
                      className="spatial-focus min-h-11 rounded-full px-3 text-xs font-bold"
                      style={{
                        backgroundColor: catStyle.bg,
                        color: catStyle.text,
                      }}
                    >
                      <option value="diagnostics">Diagnostics</option>
                      <option value="restorative">Restorative</option>
                      <option value="implants">Implants</option>
                    </select>
                    <span
                      className="hidden rounded-full px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.06em] sm:inline-flex"
                      style={{
                        backgroundColor: proc.visible
                          ? "var(--cat-rest-bg)"
                          : "rgba(245, 158, 11, 0.16)",
                        color: proc.visible
                          ? isLight
                            ? "#047857"
                            : "#6EE7B7"
                          : isLight
                            ? "#B45309"
                            : "#FBBF24",
                      }}
                    >
                      {proc.visible ? "Visible" : "Hidden"}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleProcedureVisibility(proc.id)}
                      aria-pressed={!proc.visible}
                      className="spatial-focus inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-colors"
                      style={{
                        backgroundColor: "var(--surface-inset-bg)",
                        color: proc.visible
                          ? "var(--text-primary)"
                          : isLight
                            ? "#B45309"
                            : "#FBBF24",
                      }}
                    >
                      {proc.visible ? (
                        <>
                          <Eye size={14} strokeWidth={2} aria-hidden="true" />
                          <span>Hide</span>
                        </>
                      ) : (
                        <>
                          <EyeOff
                            size={14}
                            strokeWidth={2}
                            aria-hidden="true"
                          />
                          <span>Show</span>
                        </>
                      )}
                    </button>

                    {isConfirming ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            deleteProcedure(proc.id);
                            setConfirmDeleteId(null);
                          }}
                          className="spatial-focus inline-flex min-h-11 cursor-pointer items-center rounded-full px-3.5 text-xs font-bold text-white"
                          style={{
                            background:
                              "linear-gradient(135deg, #F43F5E 0%, #E11D48 100%)",
                          }}
                        >
                          Delete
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
                        onClick={() => setConfirmDeleteId(proc.id)}
                        aria-label={`Delete procedure ${proc.title.en}`}
                        className="spatial-focus inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors hover:bg-rose-500/15"
                        style={{
                          backgroundColor: "var(--surface-inset-bg)",
                          color: isLight ? "#E11D48" : "#FB7185",
                        }}
                      >
                        <Trash2 size={15} strokeWidth={2} aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Inline Editable Fee + EN / MR / HI Titles */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor={`fee-${proc.id}`}
                      className="font-mono text-[10px] font-bold uppercase tracking-[0.08em]"
                      style={{ color: "var(--text-tertiary)" }}
                    >
                      Starting Fee ({formatFeeINR(proc.startingFee)})
                    </label>
                    <input
                      id={`fee-${proc.id}`}
                      type="number"
                      min={0}
                      max={STORE_LIMITS.maxFee}
                      step={50}
                      value={proc.startingFee}
                      onChange={(event) => {
                        const parsed = Number.parseInt(event.target.value, 10);
                        updateProcedure(proc.id, {
                          startingFee: Number.isFinite(parsed)
                            ? Math.min(STORE_LIMITS.maxFee, Math.max(0, parsed))
                            : 0,
                        });
                      }}
                      className="spatial-focus min-h-11 w-full rounded-[12px] px-3 font-mono text-sm font-bold tabular-nums"
                      style={inputStyle}
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor={`en-${proc.id}`}
                      className="font-mono text-[10px] font-bold uppercase tracking-[0.08em]"
                      style={{ color: "var(--text-tertiary)" }}
                    >
                      English Title
                    </label>
                    <input
                      id={`en-${proc.id}`}
                      type="text"
                      maxLength={STORE_LIMITS.procedureTitle}
                      value={proc.title.en}
                      onChange={(event) =>
                        updateProcedure(proc.id, {
                          title: { ...proc.title, en: event.target.value },
                        })
                      }
                      className="spatial-focus min-h-11 w-full rounded-[12px] px-3 text-sm font-medium"
                      style={inputStyle}
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor={`mr-${proc.id}`}
                      className="font-devanagari text-[11px] font-bold"
                      style={{ color: "var(--text-tertiary)" }}
                    >
                      मराठी (MR)
                    </label>
                    <input
                      id={`mr-${proc.id}`}
                      type="text"
                      maxLength={STORE_LIMITS.procedureTitle}
                      value={proc.title.mr}
                      onChange={(event) =>
                        updateProcedure(proc.id, {
                          title: { ...proc.title, mr: event.target.value },
                        })
                      }
                      className="font-devanagari spatial-focus min-h-11 w-full rounded-[12px] px-3 text-sm font-medium"
                      style={inputStyle}
                    />
                  </div>

                  <div className="flex flex-col gap-1">
                    <label
                      htmlFor={`hi-${proc.id}`}
                      className="font-devanagari text-[11px] font-bold"
                      style={{ color: "var(--text-tertiary)" }}
                    >
                      हिंदी (HI)
                    </label>
                    <input
                      id={`hi-${proc.id}`}
                      type="text"
                      maxLength={STORE_LIMITS.procedureTitle}
                      value={proc.title.hi}
                      onChange={(event) =>
                        updateProcedure(proc.id, {
                          title: { ...proc.title, hi: event.target.value },
                        })
                      }
                      className="font-devanagari spatial-focus min-h-11 w-full rounded-[12px] px-3 text-sm font-medium"
                      style={inputStyle}
                    />
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
