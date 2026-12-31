"use client";

import { motion, useReducedMotion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Moon,
  Sun,
} from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { BrandMark } from "@/components/BrandMark";
import { useTheme } from "@/components/ThemeProvider";
import { EASE, INSTANT, SPRING } from "@/lib/motion";

/** Props for the single-login admin gate component. */
export interface AdminLoginGateProps {
  /** Clinic name displayed in the login card header. */
  clinicName: string;
  /** Location subtitle displayed below the clinic name. */
  locationShort: string;
  /** Invoked once the server sets the signed HttpOnly admin session cookie. */
  onAuthenticated: () => void;
}

/**
 * Spatial glassmorphic single-login screen guarding `/admin`, VoiceDesk SSO,
 * and live AI sync when server-side admin authentication is configured.
 */
export function AdminLoginGate({
  clinicName,
  locationShort,
  onAuthenticated,
}: AdminLoginGateProps) {
  const { isLight, toggleTheme } = useTheme();
  const reduced = useReducedMotion() === true;

  const [password, setPassword] = useState<string>("");
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!password) {
      setError("Enter the clinic admin password.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        cache: "no-store",
        body: JSON.stringify({ password }),
      });

      const payload = (await response.json().catch(() => null)) as {
        ok?: boolean;
        error?: string;
      } | null;

      if (!response.ok || !payload?.ok) {
        setError(payload?.error || "Incorrect admin password.");
        return;
      }

      setPassword("");
      onAuthenticated();
    } catch {
      setError("Could not reach the server. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-x-clip px-4 py-10">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
        style={{
          backgroundColor: isLight ? "#F8FAFC" : "#060B14",
          backgroundImage: isLight
            ? "linear-gradient(180deg, #FFFFFF 0%, #F8FAFC 52%, #F4F7FB 100%)"
            : [
                "radial-gradient(62% 48% at 50% -10%, rgba(14,165,233,0.16) 0%, transparent 72%)",
                "radial-gradient(48% 42% at 88% 18%, rgba(79,70,229,0.16) 0%, transparent 68%)",
                "radial-gradient(44% 40% at 8% 76%, rgba(16,185,129,0.12) 0%, transparent 70%)",
              ].join(", "),
        }}
      />

      <motion.div
        initial={reduced ? false : { opacity: 0, y: 14, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={reduced ? INSTANT : { duration: 0.28, ease: EASE }}
        className="glass-2 flex w-full max-w-[420px] flex-col gap-5 rounded-[26px] p-5 sm:p-7"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <BrandMark className="h-9 w-9 shrink-0" />
            <div className="min-w-0">
              <p
                className="truncate text-sm font-bold tracking-[-0.02em]"
                style={{ color: "var(--text-primary)" }}
              >
                {clinicName}
              </p>
              <p
                className="truncate font-mono text-[10px] font-medium"
                style={{ color: "var(--text-tertiary)" }}
              >
                {locationShort}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              isLight
                ? "Switch to Spatial Dark mode"
                : "Switch to Clinical Light mode"
            }
            aria-pressed={isLight}
            className="spatial-focus inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full"
            style={{
              backgroundColor: "var(--pill-track-bg)",
              borderTop: "1px solid var(--pill-track-spec)",
              color: "var(--accent-primary)",
            }}
          >
            {isLight ? (
              <Sun size={18} strokeWidth={2} aria-hidden="true" />
            ) : (
              <Moon size={18} strokeWidth={2} aria-hidden="true" />
            )}
          </button>
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-2">
            <span
              className="grid h-9 w-9 shrink-0 place-items-center rounded-xl"
              style={{
                backgroundColor: "var(--cat-imp-bg)",
                color: "var(--cat-imp-text)",
              }}
              aria-hidden="true"
            >
              <Lock size={17} strokeWidth={2.2} />
            </span>
            <h1
              className="text-xl font-bold tracking-[-0.02em]"
              style={{ color: "var(--text-primary)" }}
            >
              Clinic Admin Sign-In
            </h1>
          </div>
          <p
            className="text-xs leading-relaxed sm:text-[13px]"
            style={{ color: "var(--text-secondary)" }}
          >
            Sign in once to unlock the clinic console, VoiceDesk AI Leads portal,
            and live AI brain sync.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="admin-login-password"
              className="text-xs font-semibold"
              style={{ color: "var(--text-secondary)" }}
            >
              Admin Password
            </label>
            <div className="relative flex items-center">
              <input
                id="admin-login-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  if (error) setError(null);
                }}
                placeholder="Enter admin password"
                disabled={submitting}
                className="spatial-focus min-h-11 w-full rounded-[14px] pl-3.5 pr-12 text-sm"
                style={{
                  backgroundColor: "var(--surface-inset-bg)",
                  borderTop: "1px solid var(--glass-1-spec)",
                  boxShadow: "var(--surface-inset-shadow)",
                  color: "var(--text-primary)",
                }}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="spatial-focus absolute right-0 inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-[14px]"
                style={{ color: "var(--text-tertiary)" }}
              >
                {showPassword ? (
                  <EyeOff size={17} strokeWidth={2} aria-hidden="true" />
                ) : (
                  <Eye size={17} strokeWidth={2} aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {error ? (
            <p
              role="alert"
              className="flex items-start gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold leading-relaxed"
              style={{
                backgroundColor: "rgba(244, 63, 94, 0.14)",
                color: isLight ? "#BE123C" : "#FDA4AF",
              }}
            >
              <AlertCircle
                size={15}
                strokeWidth={2.2}
                className="mt-0.5 shrink-0"
                aria-hidden="true"
              />
              <span>{error}</span>
            </p>
          ) : null}

          <motion.button
            type="submit"
            disabled={submitting}
            whileTap={reduced ? undefined : { scale: 0.98 }}
            transition={SPRING.pop}
            className="cta-primary spatial-focus inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full px-5 text-sm font-bold disabled:cursor-wait disabled:opacity-70"
          >
            {submitting ? (
              <>
                <Loader2
                  size={16}
                  strokeWidth={2.2}
                  className={reduced ? "" : "animate-spin"}
                  aria-hidden="true"
                />
                <span>Signing In...</span>
              </>
            ) : (
              <>
                <Lock size={15} strokeWidth={2.2} aria-hidden="true" />
                <span>Sign In to Admin</span>
              </>
            )}
          </motion.button>
        </form>

        <div
          className="flex items-center justify-between pt-3"
          style={{ borderTop: "1px solid var(--surface-hairline)" }}
        >
          <span
            className="font-mono text-[10px] font-semibold uppercase tracking-[0.08em]"
            style={{ color: "var(--text-tertiary)" }}
          >
            HttpOnly Signed Session
          </span>
          <Link
            href="/"
            className="spatial-focus inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-xs font-semibold"
            style={{ color: "var(--accent-primary)" }}
          >
            <ArrowLeft size={14} strokeWidth={2.2} aria-hidden="true" />
            <span>Back to Site</span>
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
