"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Inbox,
  Lock,
  MessageCircle,
  RotateCcw,
  Star,
  Trash2,
} from "lucide-react";
import { useMemo, useState } from "react";
import { useClinicStore } from "@/components/ClinicStoreProvider";
import { useTheme } from "@/components/ThemeProvider";
import { type PrivateFeedback } from "@/lib/clinicStore";
import { EASE, INSTANT, SPRING } from "@/lib/motion";
import {
  buildSafeWhatsAppHref,
  sanitizePhoneDigits,
} from "@/lib/security";

type InboxFilter = "All" | "Unread" | "Resolved";

/** Which inbox filter pills to offer. */
const FILTER_OPTIONS: readonly InboxFilter[] = [
  "All",
  "Unread",
  "Resolved",
] as const;

/**
 * Render 1–3 filled amber stars (the private branch never stores 4–5) as
 * a compact, accessible rating badge.
 */
function RatingBadge({ rating }: { rating: number }) {
  return (
    <span
      className="inline-flex items-center gap-0.5"
      role="img"
      aria-label={`${rating} out of 5 star rating`}
    >
      {[1, 2, 3].map((star) => {
        const lit = star <= rating;
        return (
          <Star
            key={star}
            size={14}
            strokeWidth={2}
            aria-hidden="true"
            style={{
              color: lit ? "#F59E0B" : "var(--text-tertiary)",
              fill: lit ? "#F59E0B" : "transparent",
            }}
          />
        );
      })}
    </span>
  );
}

/**
 * Admin Review Shield Inbox tab: filterable 1–3 star private feedback pulled
 * from the shared store, with All/Unread/Resolved pills, a live unread badge,
 * 1-click resolve/reopen, a sanitized message readout, and a polite
 * "WhatsApp Apology / Follow-Up" deep link.
 */
export function AdminReviewInboxTab() {
  const { isLight } = useTheme();
  const {
    profile,
    privateFeedbacks,
    unreadFeedbackCount,
    toggleFeedbackStatus,
    deleteFeedback,
  } = useClinicStore();
  const reduced = useReducedMotion() === true;

  const [filter, setFilter] = useState<InboxFilter>("All");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const counts = useMemo(() => {
    const unread = privateFeedbacks.filter(
      (fb) => fb.status === "unread",
    ).length;
    const resolved = privateFeedbacks.length - unread;
    return {
      All: privateFeedbacks.length,
      Unread: unread,
      Resolved: resolved,
    } as Record<InboxFilter, number>;
  }, [privateFeedbacks]);

  const visibleFeedbacks = useMemo(() => {
    if (filter === "All") return privateFeedbacks;
    return privateFeedbacks.filter(
      (fb) => fb.status === (filter === "Unread" ? "unread" : "resolved"),
    );
  }, [filter, privateFeedbacks]);

  /**
   * Build a polite, pre-filled apology / follow-up WhatsApp link. When the
   * patient supplied a reachable number, target it (falling back to the
   * clinic line so the message is still reachable); otherwise just open the
   * clinic's own WhatsApp so the manager can log the response.
   */
  const buildReplyHref = (feedback: PrivateFeedback): string => {
    const patientDigits = sanitizePhoneDigits(feedback.phone);
    const patientName = feedback.patientName || "patient";
    const politeText =
      feedback.status === "unread"
        ? `Hello ${patientName}, thank you for sharing your concerns with ${profile.clinicName}. We take this seriously and the clinic manager will call you back very soon to make it right.`
        : `Hello ${patientName}, thank you for your patience with ${profile.clinicName}. We have addressed your feedback — please let us know if there is anything else we can do.`;
    return buildSafeWhatsAppHref(
      patientDigits,
      profile.whatsappNumber,
      politeText,
    );
  };

  const canReachPatient = (feedback: PrivateFeedback): boolean =>
    sanitizePhoneDigits(feedback.phone).length > 0;

  return (
    <div className="flex flex-col gap-4">
      {/* Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl"
            style={{
              backgroundColor: "var(--cat-imp-bg)",
              color: "var(--cat-imp-text)",
            }}
            aria-hidden="true"
          >
            <Inbox size={19} strokeWidth={2.1} />
          </span>
          <div>
            <h2
              className="text-[16px] font-bold tracking-[-0.01em]"
              style={{ color: "var(--text-primary)" }}
            >
              Review Shield Inbox
            </h2>
            <p className="text-xs" style={{ color: "var(--text-secondary)" }}>
              Private 1–3 star feedback from /review. Never posted publicly.
            </p>
          </div>
        </div>

        <span
          className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-mono text-[11px] font-bold tabular-nums"
          style={{
            backgroundColor:
              unreadFeedbackCount > 0 ? "var(--cat-imp-bg)" : "var(--cat-rest-bg)",
            color:
              unreadFeedbackCount > 0
                ? "var(--cat-imp-text)"
                : isLight
                  ? "#047857"
                  : "#6EE7B7",
          }}
        >
          <Lock size={13} strokeWidth={2.2} aria-hidden="true" />
          <span>{unreadFeedbackCount} Unread</span>
        </span>
      </div>

      {/* Filter Pills */}
      <div
        role="tablist"
        aria-label="Filter feedback by status"
        className="flex flex-wrap items-center gap-1.5"
      >
        {FILTER_OPTIONS.map((option) => {
          const isActive = filter === option;
          return (
            <motion.button
              key={option}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setFilter(option)}
              whileTap={reduced ? undefined : { scale: 0.96 }}
              transition={SPRING.pop}
              className={`spatial-focus relative inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition-colors`}
              style={{
                backgroundColor: isActive
                  ? "var(--grad-brand)"
                  : "var(--surface-inset-bg)",
                color: isActive ? "#FFFFFF" : "var(--text-secondary)",
              }}
            >
              <span>{option}</span>
              <span
                className="inline-flex min-w-5 items-center justify-center rounded-full px-1.5 font-mono text-[10px] font-bold tabular-nums"
                style={{
                  backgroundColor: isActive
                    ? "rgba(255,255,255,0.24)"
                    : "var(--pill-track-bg)",
                  color: isActive ? "#FFFFFF" : "var(--text-tertiary)",
                }}
              >
                {counts[option]}
              </span>
            </motion.button>
          );
        })}
      </div>

      {/* Feedback Cards */}
      <div className="flex flex-col gap-3">
        {visibleFeedbacks.length === 0 ? (
          <div
            className="rounded-[18px] p-6 text-center text-sm"
            style={{
              backgroundColor: "var(--surface-inset-bg)",
              color: "var(--text-secondary)",
            }}
          >
            {filter === "Unread"
              ? "No unread feedback. You are all caught up."
              : filter === "Resolved"
                ? "No resolved feedback yet."
                : "No private feedback has been shared yet."}
          </div>
        ) : (
          <AnimatePresence mode="popLayout" initial={false}>
            {visibleFeedbacks.map((feedback) => {
              const isUnread = feedback.status === "unread";
              return (
                <motion.article
                  key={feedback.id}
                  layout
                  initial={reduced ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={
                    reduced
                      ? undefined
                      : { opacity: 0, scale: 0.97, transition: INSTANT }
                  }
                  transition={reduced ? INSTANT : { duration: 0.2, ease: EASE }}
                  className="flex flex-col gap-3 rounded-[18px] p-4"
                  style={{
                    backgroundColor: "var(--glass-1-bg)",
                    borderTop: "1px solid var(--surface-hairline)",
                    boxShadow: "var(--surface-inset-shadow)",
                    outline: isUnread
                      ? "2px solid rgba(14,165,233,0.28)"
                      : "none",
                  }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className="truncate text-[14px] font-bold"
                        style={{ color: "var(--text-primary)" }}
                      >
                        {feedback.patientName || "Patient"}
                      </span>
                      <span
                        className="inline-flex items-center rounded-full px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.05em]"
                        style={{
                          backgroundColor: isUnread
                            ? "var(--cat-imp-bg)"
                            : "var(--cat-rest-bg)",
                          color: isUnread
                            ? "var(--cat-imp-text)"
                            : isLight
                              ? "#047857"
                              : "#6EE7B7",
                        }}
                      >
                        {isUnread ? "Unread" : "Resolved"}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <RatingBadge rating={feedback.rating} />
                      <span
                        className="font-mono text-[11px] tabular-nums"
                        style={{ color: "var(--text-tertiary)" }}
                      >
                        {new Date(feedback.createdAt).toLocaleDateString(
                          "en-IN",
                          { day: "2-digit", month: "short", year: "numeric" },
                        )}
                      </span>
                    </div>
                  </div>

                  {feedback.phone ? (
                    <span
                      className="font-mono text-[12px] tabular-nums"
                      style={{ color: "var(--text-secondary)" }}
                    >
                      {feedback.phone}
                    </span>
                  ) : null}

                  {/* Sanitized message (store already strips HTML/XSS) */}
                  <p
                    className="whitespace-pre-wrap text-[13px] leading-relaxed"
                    style={{ color: "var(--text-primary)" }}
                  >
                    {feedback.message}
                  </p>

                  {/* Action Row */}
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <motion.button
                      type="button"
                      onClick={() => toggleFeedbackStatus(feedback.id)}
                      whileTap={reduced ? undefined : { scale: 0.97 }}
                      transition={SPRING.pop}
                      className="spatial-focus inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full px-4 text-xs font-bold transition-colors hover:bg-[var(--surface-hover)]"
                      style={{
                        backgroundColor: "var(--pill-track-bg)",
                        borderTop: "1px solid var(--pill-track-spec)",
                        color: "var(--text-primary)",
                      }}
                    >
                      <RotateCcw size={15} strokeWidth={2.1} aria-hidden="true" />
                      <span>{isUnread ? "Mark Resolved" : "Reopen"}</span>
                    </motion.button>

                    <motion.a
                      href={buildReplyHref(feedback)}
                      target="_blank"
                      rel="noopener noreferrer"
                      whileTap={reduced ? undefined : { scale: 0.97 }}
                      transition={SPRING.pop}
                      className="spatial-focus inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full px-4 text-xs font-bold text-white"
                      style={{ background: "var(--grad-emerald)" }}
                    >
                      <MessageCircle size={15} strokeWidth={2.1} aria-hidden="true" />
                      <span>
                        {isUnread ? "WhatsApp Apology" : "WhatsApp Follow-Up"}
                      </span>
                      {!canReachPatient(feedback) ? (
                        <span className="font-mono text-[9px] opacity-80">(clinic line)</span>
                      ) : null}
                    </motion.a>

                    <div className="ml-auto">
                      {confirmDeleteId === feedback.id ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => deleteFeedback(feedback.id)}
                            className="spatial-focus inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-bold text-white"
                            style={{
                              background:
                                "linear-gradient(135deg, #F43F5E 0%, #E11D48 100%)",
                            }}
                          >
                            <Trash2 size={14} strokeWidth={2.1} aria-hidden="true" />
                            <span>Confirm</span>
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
                          onClick={() => setConfirmDeleteId(feedback.id)}
                          aria-label={`Delete feedback from ${feedback.patientName}`}
                          className="spatial-focus inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full transition-colors hover:bg-rose-500/15"
                          style={{ color: isLight ? "#E11D48" : "#FB7185" }}
                        >
                          <Trash2 size={16} strokeWidth={2} aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}
