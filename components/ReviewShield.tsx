"use client";

import {
  AnimatePresence,
  motion,
  useReducedMotion,
} from "framer-motion";
import {
  ArrowUpRight,
  Lock,
  MessageCircle,
  ShieldCheck,
  Star,
} from "lucide-react";
import {
  useCallback,
  useMemo,
  useState,
  type ChangeEvent as ReactChangeEvent,
  type FormEvent as ReactFormEvent,
} from "react";
import { useClinicStore } from "@/components/ClinicStoreProvider";
import { SaveClinicContactButton } from "@/components/SaveClinicContactButton";
import { useTheme } from "@/components/ThemeProvider";
import { STORE_LIMITS, type ClinicProfile } from "@/lib/clinicStore";
import { EASE, INSTANT, SPRING } from "@/lib/motion";
import {
  buildSafeWhatsAppHref,
  isSafeHttpUrl,
  sanitizeInlineText,
  sanitizeMessageText,
  sanitizePhoneDigits,
  sanitizeStoredText,
} from "@/lib/security";

/** A single 1–5 review rating that routes to the public Google shield. */
type StarRating = 0 | 1 | 2 | 3 | 4 | 5;

/** Which branch of the shield body is active for the current selection. */
type ShieldBranch = "none" | "public" | "private";

/** Resolve the active shield body branch from the selected star count. */
function resolveBranch(rating: StarRating): ShieldBranch {
  if (rating === 0) return "none";
  if (rating >= 4) return "public";
  return "private";
}

/** Props for the interactive 5-star selector with hover + tap feedback. */
interface StarSelectorProps {
  /** Currently committed rating (0 = none). */
  value: StarRating;
  /** Commit a 1–5 rating. */
  onSelect: (next: StarRating) => void;
  /** Whether the theme is in Clinical Light mode. */
  isLight: boolean;
  /** Whether reduced motion is requested. */
  reduced: boolean;
}

/**
 * Crisp 1-to-5 interactive SVG star selector. Uses pure `lucide` star
 * glyphs (data/chart artwork is allowed; stars here are the rating control
 * itself, driven by `fill` state rather than an emoji). ARIA-labelled and
 * keyboard-accessible via a native radiogroup.
 */
function StarSelector({
  value,
  onSelect,
  isLight,
  reduced,
}: StarSelectorProps) {
  const [hover, setHover] = useState<number>(0);
  const activeCount = hover > 0 ? hover : value;
  const amberFill = "#F59E0B";
  const amberText = isLight ? "#B45309" : "#FBBF24";

  return (
    <div
      role="radiogroup"
      aria-label="Select your visit rating from 1 to 5 stars"
      className="flex items-center justify-center gap-2"
      onMouseLeave={() => setHover(0)}
    >
      {[1, 2, 3, 4, 5].map((star) => {
        const lit = star <= activeCount;
        const isCommitted = star === value;
        return (
          <button
            key={star}
            type="button"
            role="radio"
            aria-checked={isCommitted}
            aria-label={`${star} star${star === 1 ? "" : "s"}`}
            onMouseEnter={() => setHover(star)}
            onFocus={() => setHover(star)}
            onBlur={() => setHover(0)}
            onClick={() => onSelect(star as StarRating)}
            className="spatial-focus grid h-12 w-12 cursor-pointer place-items-center rounded-2xl transition-transform"
            style={{
              backgroundColor:
                lit ? "rgba(245, 158, 11, 0.14)" : "transparent",
            }}
          >
            <motion.span
              animate={
                reduced
                  ? undefined
                  : lit
                    ? { scale: [1, 1.18, 1], opacity: 1 }
                    : { scale: 1, opacity: 1 }
              }
              transition={
                reduced ? INSTANT : { duration: 0.32, ease: EASE }
              }
              className="grid place-items-center"
            >
              <Star
                size={30}
                strokeWidth={1.9}
                style={{
                  color: lit ? amberFill : "var(--text-tertiary)",
                  fill: lit ? amberFill : "transparent",
                  transition: "fill 0.2s ease, color 0.2s ease",
                }}
                aria-hidden="true"
              />
            </motion.span>
          </button>
        );
      })}

      <span
        className="ml-1 hidden font-mono text-xs font-bold tabular-nums sm:inline"
        style={{ color: value > 0 ? amberText : "var(--text-tertiary)" }}
      >
        {value > 0 ? `${value} / 5` : "Tap to rate"}
      </span>
    </div>
  );
}

/** Props for the live clinic identity slice the shield reads. */
interface ShieldProfile {
  profile: ClinicProfile;
}

/**
 * Smart Google Review Shield body: 1–5 star selector, then either the
 * public "Post Review on Google" appreciation card (4–5 stars) or the calm,
 * private "Share Directly with Dr." feedback form (1–3 stars). Sanitizes and
 * strips all HTML/XSS from the private message before persisting it into the
 * shared clinic store so it appears live in /admin across tabs.
 */
export function ReviewShield({ profile }: ShieldProfile) {
  const { isLight } = useTheme();
  const { addPrivateFeedback } = useClinicStore();
  const reduced = useReducedMotion() === true;

  const [rating, setRating] = useState<StarRating>(0);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [message, setMessage] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const branch = useMemo(() => resolveBranch(rating), [rating]);
  const hasReviewUrl = isSafeHttpUrl(profile.googleReviewUrl);

  const handleSelect = useCallback((next: StarRating) => {
    setRating(next);
    setSubmitted(false);
  }, []);

  const handleNameChange = useCallback(
    (event: ReactChangeEvent<HTMLInputElement>) => {
      setName(sanitizeInlineText(event.target.value, STORE_LIMITS.patientName));
    },
    [],
  );

  const handlePhoneChange = useCallback(
    (event: ReactChangeEvent<HTMLInputElement>) => {
      // Digits only, capped at E.164 max (15) so the input is always safe.
      setPhone(sanitizePhoneDigits(event.target.value));
    },
    [],
  );

  const handleMessageChange = useCallback(
    (event: ReactChangeEvent<HTMLTextAreaElement>) => {
      // Strip control chars and HTML tag patterns live without trimming spaces.
      const cleaned = sanitizeInlineText(
        event.target.value,
        STORE_LIMITS.feedbackMessage,
      ).replace(/<[^>]*>/g, " ");
      setMessage(cleaned);
    },
    [],
  );

  const handleSubmit = useCallback(
    (event: ReactFormEvent) => {
      event.preventDefault();
      const cleanName = sanitizeStoredText(name, STORE_LIMITS.patientName);
      const cleanMessage = sanitizeMessageText(
        message,
        STORE_LIMITS.feedbackMessage,
      );
      if (!cleanName || !cleanMessage || rating === 0) return;
      addPrivateFeedback({
        patientName: cleanName,
        phone: sanitizePhoneDigits(phone),
        rating: (rating >= 1 && rating <= 3 ? rating : 3) as 1 | 2 | 3,
        message: cleanMessage,
      });
      setSubmitted(true);
    },
    [addPrivateFeedback, name, message, phone, rating],
  );

  const waManagerHref = useMemo(() => {
    const clinic = profile.clinicName || "the clinic";
    const text = `Hello ${clinic}, I am ${
      sanitizeStoredText(name, STORE_LIMITS.patientName) || "a patient"
    }. Thank you for reading my private feedback — please reach out so we can sort this out together.`;
    return buildSafeWhatsAppHref(
      profile.whatsappNumber,
      profile.whatsappNumber,
      text,
    );
  }, [name, profile]);

  const emeraldText = isLight ? "#047857" : "#34D399";
  const amberText = isLight ? "#B45309" : "#FBBF24";

  const inputStyle = {
    backgroundColor: "var(--surface-inset-bg)",
    borderTop: "1px solid var(--glass-1-spec)",
    boxShadow: "var(--surface-inset-shadow)",
    color: "var(--text-primary)",
  };

  return (
    <div className="mx-auto flex w-full max-w-[640px] flex-col gap-5 sm:max-w-[720px]">
      {/* Shield Identity + Star Selector Card */}
      <section
        aria-labelledby="review-shield-heading"
        className="glass-1 flex flex-col gap-5 rounded-[24px] p-5 sm:p-7"
      >
        <div className="flex flex-col items-center gap-2 text-center">
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.1em]"
            style={{
              backgroundColor: "var(--cat-imp-bg)",
              color: "var(--cat-imp-text)",
            }}
          >
            <ShieldCheck size={13} strokeWidth={2.3} aria-hidden="true" />
            <span>Private &amp; Secure Feedback</span>
          </span>
          <h1
            id="review-shield-heading"
            className="text-[26px] font-bold leading-tight tracking-[-0.02em] sm:text-[32px]"
            style={{ color: "var(--text-primary)" }}
          >
            How was your visit to{" "}
            <span className="text-gradient-brand">{profile.clinicName}</span>?
          </h1>
          <p
            className="max-w-[48ch] text-sm leading-relaxed"
            style={{ color: "var(--text-secondary)" }}
          >
            Lead Clinician {profile.doctorName} &bull; {profile.phoneDisplay} &bull;{" "}
            {profile.locationShort}
          </p>
        </div>

        <StarSelector
          value={rating}
          onSelect={handleSelect}
          isLight={isLight}
          reduced={reduced}
        />

        <AnimatePresence mode="wait" initial={false}>
          {/* 4–5 Stars → Public Google Review Appreciation Card */}
          {branch === "public" ? (
            <motion.div
              key="public-branch"
              initial={reduced ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? undefined : { opacity: 0, y: -6 }}
              transition={reduced ? INSTANT : { duration: 0.22, ease: EASE }}
              className="flex flex-col items-center gap-4 rounded-3xl p-5 text-center"
              style={{
                background: isLight
                  ? "linear-gradient(135deg, rgba(209,250,229,0.7) 0%, rgba(224,242,254,0.7) 100%)"
                  : "linear-gradient(135deg, rgba(16,185,129,0.16) 0%, rgba(14,165,233,0.14) 100%)",
                boxShadow:
                  "inset 0 1px 0 rgba(255,255,255,0.5), 0 12px 30px -18px rgba(16,185,129,0.5)",
              }}
            >
              <motion.div
                initial={reduced ? false : { scale: 0.9, rotate: -8 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={reduced ? INSTANT : SPRING.pop}
                className="grid h-14 w-14 place-items-center rounded-2xl"
                style={{
                  background: "var(--grad-emerald)",
                  color: "#FFFFFF",
                  boxShadow: "0 12px 26px -10px rgba(16,185,129,0.6)",
                }}
              >
                <Star size={26} strokeWidth={2} fill="currentColor" aria-hidden="true" />
              </motion.div>

              <div className="flex flex-col gap-1">
                <h2
                  className="text-[18px] font-bold tracking-[-0.015em]"
                  style={{ color: "var(--text-primary)" }}
                >
                  We are so glad your smile went well
                </h2>
                <p className="max-w-[42ch] text-[13px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                  A short public review helps other Nagpur families find us.
                  Tap below to share your experience on Google.
                </p>
              </div>

              <div className="flex w-full flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-center">
                {hasReviewUrl ? (
                  <motion.a
                    href={profile.googleReviewUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    whileTap={reduced ? undefined : { scale: 0.97 }}
                    transition={SPRING.pop}
                    className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full px-6 text-sm font-bold text-white sm:w-auto"
                    style={{
                      background: "var(--grad-emerald)",
                      boxShadow: "0 12px 28px -10px rgba(16,185,129,0.6)",
                    }}
                  >
                    <ArrowUpRight size={17} strokeWidth={2.2} aria-hidden="true" />
                    <span>Post Review on Google</span>
                  </motion.a>
                ) : (
                  <p className="rounded-2xl px-4 py-3 text-[13px] font-medium" style={{ color: "var(--text-secondary)" }}>
                    Google review link not configured yet. Please call{" "}
                    {profile.phoneDisplay} or ask at reception to leave a review.
                  </p>
                )}
                <SaveClinicContactButton className="w-full sm:w-auto sm:min-h-12" />
              </div>
            </motion.div>
          ) : null}

          {/* 1–3 Stars → Calm Private "Share Directly" Form */}
          {branch === "private" ? (
            submitted ? (
              <motion.div
                key="private-sent"
                initial={reduced ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={reduced ? INSTANT : { duration: 0.22, ease: EASE }}
                className="flex flex-col items-center gap-4 rounded-3xl p-6 text-center"
                style={{
                  background: isLight
                    ? "linear-gradient(135deg, rgba(224,242,254,0.7) 0%, rgba(224,231,255,0.7) 100%)"
                    : "linear-gradient(135deg, rgba(56,189,248,0.14) 0%, rgba(79,70,229,0.16) 100%)",
                }}
              >
                <div
                  className="grid h-14 w-14 place-items-center rounded-2xl"
                  style={{
                    background: "var(--grad-brand)",
                    color: "#FFFFFF",
                    boxShadow: "0 12px 26px -10px rgba(56,189,248,0.55)",
                  }}
                >
                  <Lock size={24} strokeWidth={2.1} aria-hidden="true" />
                </div>
                <div className="flex flex-col gap-1">
                  <h2 className="text-[18px] font-bold" style={{ color: "var(--text-primary)" }}>
                    Thank you, your feedback is with us
                  </h2>
                  <p className="max-w-[44ch] text-[13px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                    Your note was sent privately to {profile.doctorName}. The
                    clinic manager will reach out soon, no public post needed.
                  </p>
                </div>
                <div className="flex w-full flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-center">
                  <motion.a
                    href={waManagerHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    whileTap={reduced ? undefined : { scale: 0.97 }}
                    transition={SPRING.pop}
                    className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full px-5 text-sm font-semibold sm:w-auto"
                    style={{
                      background: "var(--grad-emerald)",
                      color: "#FFFFFF",
                    }}
                  >
                    <MessageCircle size={16} strokeWidth={2.1} aria-hidden="true" />
                    <span>Speak to Clinic Manager on WhatsApp</span>
                  </motion.a>
                  <SaveClinicContactButton className="w-full sm:w-auto sm:min-h-12" />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSubmitted(false);
                    setName("");
                    setPhone("");
                    setMessage("");
                    setRating(0);
                  }}
                  className="spatial-focus min-h-11 cursor-pointer text-[12px] font-semibold underline underline-offset-2"
                  style={{ color: "var(--text-tertiary)" }}
                >
                  Share more feedback
                </button>
              </motion.div>
            ) : (
              <motion.form
                key="private-form"
                onSubmit={handleSubmit}
                noValidate
                initial={reduced ? false : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={reduced ? INSTANT : { duration: 0.22, ease: EASE }}
                className="flex flex-col gap-4 rounded-3xl p-5"
                style={{
                  backgroundColor: "var(--surface-inset-bg)",
                  boxShadow: "var(--surface-inset-shadow)",
                }}
              >
                <div className="flex flex-col gap-1">
                  <h2
                    className="text-[16px] font-bold tracking-[-0.01em]"
                    style={{ color: "var(--text-primary)" }}
                  >
                    Share Directly with {profile.doctorName}
                  </h2>
                  <p className="text-[13px] leading-relaxed" style={{ color: "var(--text-secondary)" }}>
                    Thank you for being honest. Tell us what went wrong and we
                    will make it right. This stays private — no public post.
                  </p>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="review-patient-name"
                    className="text-xs font-semibold"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Your Name <span style={{ color: amberText }} aria-hidden="true">*</span>
                  </label>
                  <input
                    id="review-patient-name"
                    type="text"
                    required
                    value={name}
                    onChange={handleNameChange}
                    maxLength={STORE_LIMITS.patientName}
                    autoComplete="name"
                    placeholder="e.g. Rohan Kulkarni"
                    className="spatial-focus min-h-11 w-full rounded-[14px] px-3.5 text-sm"
                    style={inputStyle}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="review-patient-phone"
                    className="text-xs font-semibold"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    Phone Number <span style={{ color: "var(--text-tertiary)" }} className="font-normal">(Optional)</span>
                  </label>
                  <input
                    id="review-patient-phone"
                    type="tel"
                    inputMode="numeric"
                    value={phone}
                    onChange={handlePhoneChange}
                    maxLength={15}
                    autoComplete="tel"
                    placeholder="10-digit mobile"
                    className="spatial-focus min-h-11 w-full rounded-[14px] px-3.5 font-mono text-sm tabular-nums"
                    style={inputStyle}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="review-feedback-message"
                    className="text-xs font-semibold"
                    style={{ color: "var(--text-secondary)" }}
                  >
                    What can we do better?{" "}
                    <span style={{ color: amberText }} aria-hidden="true">*</span>
                  </label>
                  <textarea
                    id="review-feedback-message"
                    value={message}
                    onChange={handleMessageChange}
                    maxLength={STORE_LIMITS.feedbackMessage}
                    rows={4}
                    required
                    placeholder="Share your experience. HTML and links are stripped for safety."
                    className="spatial-focus min-h-24 w-full resize-y rounded-[14px] px-3.5 py-3 text-sm"
                    style={inputStyle}
                  />
                  <div className="flex items-center justify-between">
                    <span className="text-[11px]" style={{ color: "var(--text-tertiary)" }}>
                      {message.length} / {STORE_LIMITS.feedbackMessage}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium" style={{ color: emeraldText }}>
                      <Lock size={11} strokeWidth={2.3} aria-hidden="true" />
                      <span>Private &amp; encrypted in your browser</span>
                    </span>
                  </div>
                </div>

                <motion.button
                  type="submit"
                  whileTap={reduced ? undefined : { scale: 0.98 }}
                  transition={SPRING.pop}
                  className="inline-flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full px-6 text-sm font-bold text-white"
                  style={{
                    background: "var(--grad-brand)",
                    boxShadow: "0 12px 28px -10px rgba(56,189,248,0.55)",
                  }}
                >
                  <ShieldCheck size={17} strokeWidth={2.2} aria-hidden="true" />
                  <span>Send Private Feedback</span>
                </motion.button>
              </motion.form>
            )
          ) : null}

          {/* No selection yet → gentle prompt */}
          {branch === "none" ? (
            <motion.p
              key="none-branch"
              initial={reduced ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={reduced ? INSTANT : { duration: 0.2, ease: EASE }}
              className="text-center text-[13px] leading-relaxed"
              style={{ color: "var(--text-tertiary)" }}
            >
              Tap the stars above to tell us how your visit felt.
            </motion.p>
          ) : null}
        </AnimatePresence>
      </section>

      {/* DCI Privacy Footnote */}
      <p className="px-2 text-center text-[11px] leading-relaxed" style={{ color: "var(--text-tertiary)" }}>
        Your details are stored only in this browser session for the demo and
        never sold. Public reviews are shared with Google at your choice.
      </p>
    </div>
  );
}
