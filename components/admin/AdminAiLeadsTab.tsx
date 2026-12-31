"use client";

import { motion, useReducedMotion } from "framer-motion";
import {
  AlertTriangle,
  Headset,
  KeyRound,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useTheme } from "@/components/ThemeProvider";
import { SPRING } from "@/lib/motion";

/** Props for the single-login VoiceDesk AI Leads portal iframe tab. */
export interface AdminAiLeadsTabProps {
  /** Whether server-side admin authentication is configured. */
  adminConfigured: boolean;
  /** Whether the current browser holds a valid signed HttpOnly admin session. */
  authenticated: boolean;
  /** Invoked when `/api/voicedesk/sso` returns 401 so the login gate can re-open. */
  onSessionExpired: () => void;
}

interface SsoState {
  status: "loading" | "ready" | "error";
  embedUrl: string | null;
  expiresAtLabel: string | null;
  errorMessage: string | null;
  errorCode: string | null;
}

/**
 * Single-Login "AI Leads" tab inside `/admin`.
 * Calls `POST /api/voicedesk/sso` when active and embeds the authenticated
 * VoiceDesk AI Receptionist Leads portal in a full-width iframe.
 */
export function AdminAiLeadsTab({
  adminConfigured,
  authenticated,
  onSessionExpired,
}: AdminAiLeadsTabProps) {
  const { isLight } = useTheme();
  const reduced = useReducedMotion() === true;
  const requestSeq = useRef(0);
  const [refreshNonce, setRefreshNonce] = useState<number>(0);
  const [sso, setSso] = useState<SsoState>({
    status: "loading",
    embedUrl: null,
    expiresAtLabel: null,
    errorMessage: null,
    errorCode: null,
  });

  const canFetchSso = adminConfigured && authenticated;

  useEffect(() => {
    if (!canFetchSso) return;

    requestSeq.current += 1;
    const seq = requestSeq.current;
    const controller = new AbortController();

    fetch("/api/voicedesk/sso", {
      method: "POST",
      cache: "no-store",
      signal: controller.signal,
    })
      .then(async (response) => {
        const data = (await response.json().catch(() => null)) as {
          embed_url?: string;
          expires_in?: number;
          error?: string;
          code?: string;
        } | null;

        if (seq !== requestSeq.current) return;

        if (response.status === 401) {
          onSessionExpired();
          setSso({
            status: "error",
            embedUrl: null,
            expiresAtLabel: null,
            errorMessage: "Admin session expired. Please sign in again.",
            errorCode: "UNAUTHORIZED",
          });
          return;
        }

        if (!response.ok || !data?.embed_url) {
          setSso({
            status: "error",
            embedUrl: null,
            expiresAtLabel: null,
            errorMessage:
              data?.error || `Could not open AI Leads portal (HTTP ${response.status}).`,
            errorCode: data?.code ?? "ERROR",
          });
          return;
        }

        const ttlSec =
          typeof data.expires_in === "number" && data.expires_in > 0
            ? data.expires_in
            : 300;
        const expiresAt = new Date(Date.now() + ttlSec * 1000);
        const expiresAtLabel = expiresAt.toLocaleTimeString("en-IN", {
          hour: "numeric",
          minute: "2-digit",
        });

        setSso({
          status: "ready",
          embedUrl: data.embed_url,
          expiresAtLabel,
          errorMessage: null,
          errorCode: null,
        });
      })
      .catch((error: unknown) => {
        if (seq !== requestSeq.current) return;
        if (error instanceof Error && error.name === "AbortError") return;
        setSso({
          status: "error",
          embedUrl: null,
          expiresAtLabel: null,
          errorMessage:
            "Unable to reach the VoiceDesk SSO endpoint. Check your connection and try again.",
          errorCode: "NETWORK_ERROR",
        });
      });

    return () => {
      controller.abort();
    };
  }, [canFetchSso, refreshNonce, onSessionExpired]);

  const handleRefreshSession = useCallback(() => {
    setSso({
      status: "loading",
      embedUrl: null,
      expiresAtLabel: null,
      errorMessage: null,
      errorCode: null,
    });
    setRefreshNonce((prev) => prev + 1);
  }, []);

  if (!canFetchSso) {
    return (
      <section className="glass-1 flex flex-col items-center gap-4 rounded-[22px] p-6 text-center sm:p-10">
        <span
          className="grid h-12 w-12 place-items-center rounded-2xl"
          style={{
            backgroundColor: isLight
              ? "rgba(245, 158, 11, 0.14)"
              : "rgba(245, 158, 11, 0.2)",
            color: isLight ? "#B45309" : "#FBBF24",
          }}
          aria-hidden="true"
        >
          <KeyRound size={22} strokeWidth={2.1} />
        </span>
        <div className="flex max-w-[460px] flex-col gap-1.5">
          <h2
            className="text-base font-bold"
            style={{ color: "var(--text-primary)" }}
          >
            {adminConfigured
              ? "Sign in to view AI Leads"
              : "Server Configuration Needed"}
          </h2>
          <p
            className="text-xs leading-relaxed sm:text-[13px]"
            style={{ color: "var(--text-secondary)" }}
          >
            {adminConfigured
              ? "Your admin session is inactive. Sign in to request a secure VoiceDesk AI portal SSO session."
              : "Configure the server admin password and VoiceDesk integration key in your environment and restart the app to enable Single-Login AI Leads and live AI brain sync."}
          </p>
        </div>
      </section>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Control strip */}
      <div className="glass-1 flex flex-col gap-3 rounded-[22px] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className="grid h-10 w-10 shrink-0 place-items-center rounded-xl"
            style={{
              backgroundColor: "var(--cat-diag-bg)",
              color: "var(--cat-diag-text)",
            }}
            aria-hidden="true"
          >
            <Headset size={19} strokeWidth={2.1} />
          </span>
          <div className="min-w-0">
            <h2
              className="truncate text-[15px] font-bold tracking-[-0.01em]"
              style={{ color: "var(--text-primary)" }}
            >
              VoiceDesk AI Receptionist Portal
            </h2>
            <p
              className="flex flex-wrap items-center gap-1.5 text-xs"
              style={{ color: "var(--text-secondary)" }}
            >
              <ShieldCheck
                size={13}
                strokeWidth={2.2}
                style={{ color: isLight ? "#047857" : "#34D399" }}
                aria-hidden="true"
              />
              <span>
                {sso.status === "ready" && sso.expiresAtLabel
                  ? `Single-login SSO active until ${sso.expiresAtLabel}`
                  : sso.status === "loading"
                    ? "Establishing secure SSO session..."
                    : "SSO session unavailable"}
              </span>
            </p>
          </div>
        </div>

        <motion.button
          type="button"
          onClick={handleRefreshSession}
          disabled={sso.status === "loading"}
          whileTap={reduced ? undefined : { scale: 0.97 }}
          transition={SPRING.pop}
          className="cta-primary spatial-focus inline-flex min-h-11 w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full px-4 text-xs font-bold disabled:cursor-wait disabled:opacity-75 sm:w-auto sm:text-[13px]"
        >
          <RefreshCw
            size={15}
            strokeWidth={2.2}
            className={sso.status === "loading" && !reduced ? "animate-spin" : ""}
            aria-hidden="true"
          />
          <span>Refresh Session</span>
        </motion.button>
      </div>

      {/* Portal frame / skeleton / error */}
      {sso.status === "loading" ? (
        <section
          aria-busy="true"
          aria-label="Loading AI Receptionist Leads portal"
          className="glass-1 flex min-h-[760px] flex-col gap-4 rounded-[22px] p-4 sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              className={`h-7 w-48 rounded-full ${reduced ? "" : "animate-pulse"}`}
              style={{ backgroundColor: "var(--pill-track-bg)" }}
            />
            <div
              className={`h-7 w-28 rounded-full ${reduced ? "" : "animate-pulse"}`}
              style={{ backgroundColor: "var(--pill-track-bg)" }}
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className={`h-24 rounded-2xl ${reduced ? "" : "animate-pulse"}`}
                style={{ backgroundColor: "var(--surface-inset-bg)" }}
              />
            ))}
          </div>
          <div
            className={`flex-1 min-h-[520px] rounded-2xl ${reduced ? "" : "animate-pulse"}`}
            style={{ backgroundColor: "var(--surface-inset-bg)" }}
          />
        </section>
      ) : sso.status === "error" || !sso.embedUrl ? (
        <section
          role="alert"
          className="glass-1 flex min-h-[340px] flex-col items-center justify-center gap-4 rounded-[22px] p-6 text-center sm:p-10"
        >
          <span
            className="grid h-12 w-12 place-items-center rounded-2xl"
            style={{
              backgroundColor:
                sso.errorCode === "NOT_CONFIGURED"
                  ? isLight
                    ? "rgba(245, 158, 11, 0.14)"
                    : "rgba(245, 158, 11, 0.2)"
                  : "rgba(244, 63, 94, 0.14)",
              color:
                sso.errorCode === "NOT_CONFIGURED"
                  ? isLight
                    ? "#B45309"
                    : "#FBBF24"
                  : isLight
                    ? "#E11D48"
                    : "#FB7185",
            }}
            aria-hidden="true"
          >
            <AlertTriangle size={22} strokeWidth={2.1} />
          </span>
          <div className="flex max-w-[480px] flex-col gap-1.5">
            <h3
              className="text-base font-bold"
              style={{ color: "var(--text-primary)" }}
            >
              {sso.errorCode === "NOT_CONFIGURED"
                ? "VoiceDesk Integration Key Missing"
                : "Could Not Open AI Leads Portal"}
            </h3>
            <p
              className="text-xs leading-relaxed sm:text-[13px]"
              style={{ color: "var(--text-secondary)" }}
            >
              {sso.errorMessage || "Unable to start a VoiceDesk SSO session."}
            </p>
          </div>
          <button
            type="button"
            onClick={handleRefreshSession}
            className="spatial-focus inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-5 text-xs font-bold"
            style={{
              backgroundColor: "var(--surface-inset-bg)",
              borderTop: "1px solid var(--glass-1-spec)",
              color: "var(--text-primary)",
            }}
          >
            <RefreshCw size={14} strokeWidth={2.2} aria-hidden="true" />
            <span>Retry Connection</span>
          </button>
        </section>
      ) : (
        <section className="glass-1 overflow-hidden rounded-[22px] p-1.5 sm:p-2">
          <iframe
            src={sso.embedUrl}
            className="w-full min-h-[760px] rounded-xl border-0"
            title="AI Receptionist Leads"
            referrerPolicy="no-referrer"
          />
        </section>
      )}
    </div>
  );
}
