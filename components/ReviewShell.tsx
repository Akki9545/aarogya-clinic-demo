"use client";

import Link from "next/link";
import { ArrowLeft, Lock } from "lucide-react";
import { useClinicStore } from "@/components/ClinicStoreProvider";
import { useTheme } from "@/components/ThemeProvider";
import { BrandMark } from "@/components/BrandMark";
import { ReviewShield } from "@/components/ReviewShield";
import { VoiceAgentWidget } from "@/components/VoiceAgentWidget";

/**
 * Client wrapper providing the ambient dual-mode backdrop, a compact glass
 * top bar, and the shield body for the /review route. Kept as a dedicated
 * client component so the page itself can stay a server component and export
 * route-scoped `metadata` (robots: noindex, nofollow).
 */
export function ReviewShell() {
  const { isLight } = useTheme();
  const { profile } = useClinicStore();

  const backdrop = isLight
    ? "linear-gradient(180deg, #FFFFFF 0%, #F8FAFC 48%, #F4F7FB 100%)"
    : [
        "radial-gradient(62% 48% at 50% -10%, rgba(14,165,233,0.16) 0%, transparent 72%)",
        "radial-gradient(48% 42% at 88% 18%, rgba(79,70,229,0.16) 0%, transparent 68%)",
        "radial-gradient(44% 40% at 8% 76%, rgba(16,185,129,0.12) 0%, transparent 70%)",
      ].join(", ");

  const base = isLight ? "#F8FAFC" : "#060B14";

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
                {profile.locationShort} &bull; Review Shield
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <span
              className="hidden items-center gap-1.5 rounded-full px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.08em] sm:inline-flex"
              style={{
                backgroundColor: "var(--cat-imp-bg)",
                color: "var(--cat-imp-text)",
              }}
            >
              <Lock size={12} strokeWidth={2.2} aria-hidden="true" />
              <span>Private &amp; Secure</span>
            </span>
            <Link
              href="/"
              className="spatial-focus inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full px-3 text-xs font-semibold sm:px-4 sm:text-[13px]"
              style={{
                backgroundColor: "var(--surface-inset-bg)",
                borderTop: "1px solid var(--surface-hairline)",
                boxShadow: "var(--surface-inset-shadow)",
                color: "var(--text-secondary)",
              }}
            >
              <ArrowLeft size={15} strokeWidth={2.2} aria-hidden="true" />
              <span>Back to Site</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Shield Body */}
      <main className="flex flex-1 items-start justify-center px-4 pb-16 pt-6 sm:pt-10">
        <ReviewShield profile={profile} />
      </main>

      {/* AI voice receptionist launcher — no bottom bar on this page */}
      <VoiceAgentWidget freeFloating />
    </div>
  );
}
