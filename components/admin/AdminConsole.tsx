"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  AlertTriangle,
  ArrowLeft,
  AudioLines,
  CalendarCheck2,
  Images,
  Inbox,
  LayoutDashboard,
  MessageCircle,
  Moon,
  Radio,
  ReceiptText,
  Settings2,
  Sun,
  X,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useMemo, useState } from "react";
import { BrandMark } from "@/components/BrandMark";
import { useClinicStore } from "@/components/ClinicStoreProvider";
import { useTheme } from "@/components/ThemeProvider";
import { AdminAppointmentsTab } from "@/components/admin/AdminAppointmentsTab";
import { AdminOverviewTab } from "@/components/admin/AdminOverviewTab";
import { AdminQuickSendTab } from "@/components/admin/AdminQuickSendTab";
import { AdminRateCardTab } from "@/components/admin/AdminRateCardTab";
import { AdminReviewInboxTab } from "@/components/admin/AdminReviewInboxTab";
import { AdminSettingsTab } from "@/components/admin/AdminSettingsTab";
import { AdminSmileGalleryTab } from "@/components/admin/AdminSmileGalleryTab";
import { AdminVoiceLeadsTab } from "@/components/admin/AdminVoiceLeadsTab";
import { EASE, INSTANT, SPRING } from "@/lib/motion";
import type { QuickSendPrefill } from "@/lib/postOpGuides";

type AdminTabId =
  | "overview"
  | "appointments"
  | "rates"
  | "gallery"
  | "quicksend"
  | "review"
  | "voice"
  | "settings";

interface AdminNavItem {
  id: AdminTabId;
  label: string;
  sidebarLabel: string;
  shortLabel: string;
  description: string;
  icon: LucideIcon;
}

const ADMIN_NAV_ITEMS: readonly AdminNavItem[] = [
  {
    id: "overview",
    label: "Overview & Live Queue",
    sidebarLabel: "Live Queue",
    shortLabel: "Queue",
    description: "Real-time waiting count, wait time, status & KPIs.",
    icon: LayoutDashboard,
  },
  {
    id: "appointments",
    label: "Appointments Manager",
    sidebarLabel: "Appointments",
    shortLabel: "Book",
    description: "Confirm slots, message patients, and add walk-ins.",
    icon: CalendarCheck2,
  },
  {
    id: "rates",
    label: "Rate Card (EN / MR / HI)",
    sidebarLabel: "Rate Card",
    shortLabel: "Rates",
    description: "Edit starting fees, translations, and visibility.",
    icon: ReceiptText,
  },
  {
    id: "gallery",
    label: "Smile Gallery",
    sidebarLabel: "Smile Gallery",
    shortLabel: "Gallery",
    description:
      "Manage Before/After comparison cases with client-side image compression.",
    icon: Images,
  },
  {
    id: "quicksend",
    label: "WhatsApp Quick Send",
    sidebarLabel: "Quick Send",
    shortLabel: "Send",
    description:
      "Zero-API care guides, 6-month recalls, follow-ups, and review shields.",
    icon: MessageCircle,
  },
  {
    id: "review",
    label: "Review Shield Inbox",
    sidebarLabel: "Review Shield",
    shortLabel: "Inbox",
    description:
      "Private 1–3 star feedback from /review: resolve, reopen, and WhatsApp follow-ups.",
    icon: Inbox,
  },
  {
    id: "voice",
    label: "AI Voice Leads",
    sidebarLabel: "Voice Leads",
    shortLabel: "Voice",
    description:
      "Leads captured by the local AI voice agent via webhook: status, WhatsApp follow-ups, and cleanup.",
    icon: AudioLines,
  },
  {
    id: "settings",
    label: "Slots & Clinic Settings",
    sidebarLabel: "Slots & Settings",
    shortLabel: "Setup",
    description: "Slot availability, profile, timings, and demo reset.",
    icon: Settings2,
  },
] as const;

/**
 * Spatial Clinic Management Admin Console rendered at `/admin`.
 * Shares the same dual-mode ambient frosted glass system as `/`, with live
 * cross-tab sync, Dark/Light theme toggle, desktop sidebar, and 360px-safe
 * mobile bottom tab dock.
 */
export function AdminConsole() {
  const { isLight, toggleTheme } = useTheme();
  const {
    profile,
    appointments,
    unreadFeedbackCount,
    storageWarning,
    dismissStorageWarning,
  } = useClinicStore();
  const reduced = useReducedMotion() === true;
  const [activeTab, setActiveTab] = useState<AdminTabId>("overview");
  const [quickSendPrefill, setQuickSendPrefill] = useState<QuickSendPrefill | null>(null);

  const pendingCount = useMemo(
    () => appointments.filter((apt) => apt.status === "Pending").length,
    [appointments],
  );

  /**
   * One-tap handoff from the Appointments Manager: pre-fill the WhatsApp
   * composer with the patient's name, phone, template, and matching procedure,
   * then jump to the Quick Send tab.
   */
  const handleQuickSendPrefill = useCallback(
    (prefill: QuickSendPrefill) => {
      setQuickSendPrefill(prefill);
      setActiveTab("quicksend");
    },
    [],
  );

  const activeNav =
    ADMIN_NAV_ITEMS.find((item) => item.id === activeTab) ?? ADMIN_NAV_ITEMS[0];
  const backdropTransition = reduced ? INSTANT : { duration: 0.4, ease: EASE };
  const pillTransition = reduced ? INSTANT : SPRING.entrance;

  return (
    <div className="relative flex min-h-screen flex-col overflow-x-clip">
      {/* Dual-mode ambient backdrop mirroring SpatialShell */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        <motion.div
          className="absolute inset-0 overflow-hidden"
          initial={false}
          animate={{ opacity: isLight ? 0 : 1 }}
          transition={backdropTransition}
          style={{
            backgroundColor: "#060B14",
            backgroundImage: [
              "radial-gradient(62% 48% at 50% -10%, rgba(14,165,233,0.16) 0%, transparent 72%)",
              "radial-gradient(48% 42% at 88% 18%, rgba(79,70,229,0.16) 0%, transparent 68%)",
              "radial-gradient(44% 40% at 8% 76%, rgba(16,185,129,0.12) 0%, transparent 70%)",
            ].join(", "),
          }}
        >
          <div
            className="absolute -left-24 top-[-6%] h-[420px] w-[420px] rounded-full blur-[96px]"
            style={{ background: "rgba(14, 165, 233, 0.22)" }}
          />
          <div
            className="absolute right-[-6%] top-[14%] h-[460px] w-[460px] rounded-full blur-[110px]"
            style={{ background: "rgba(79, 70, 229, 0.22)" }}
          />
          <div
            className="absolute left-[22%] top-[55%] h-[380px] w-[380px] rounded-full blur-[110px]"
            style={{ background: "rgba(16, 185, 129, 0.14)" }}
          />
        </motion.div>

        <motion.div
          className="absolute inset-0 overflow-hidden"
          initial={false}
          animate={{ opacity: isLight ? 1 : 0 }}
          transition={backdropTransition}
          style={{
            backgroundColor: "#F8FAFC",
            backgroundImage:
              "linear-gradient(180deg, #FFFFFF 0%, #F8FAFC 48%, #F4F7FB 100%)",
          }}
        >
          <div
            className="absolute -left-20 top-[-4%] h-[440px] w-[440px] rounded-full blur-[90px]"
            style={{ background: "rgba(14, 165, 233, 0.2)" }}
          />
          <div
            className="absolute right-[-5%] top-[8%] h-[460px] w-[460px] rounded-full blur-[100px]"
            style={{ background: "rgba(79, 70, 229, 0.14)" }}
          />
          <div
            className="absolute left-[10%] top-[48%] h-[400px] w-[400px] rounded-full blur-[96px]"
            style={{ background: "rgba(16, 185, 129, 0.14)" }}
          />
        </motion.div>
      </div>

      {/* Top Sticky Admin Chrome */}
      <header className="sticky top-0 z-40 px-2.5 pt-2.5 sm:px-4 sm:pt-3 xl:px-6">
        <div className="glass-2 mx-auto flex max-w-[1380px] items-center justify-between gap-2 rounded-2xl px-2.5 py-1.5 sm:px-4 sm:py-2 xl:rounded-full">
          <div className="flex min-w-0 items-center gap-2.5">
            <BrandMark className="h-8 w-8 shrink-0 sm:h-9 sm:w-9" />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p
                  className="truncate text-[13px] font-bold leading-tight tracking-[-0.02em] sm:text-[15px]"
                  style={{ color: "var(--text-primary)" }}
                >
                  {profile.clinicName}
                </p>
                <span
                  className="hidden rounded-full px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.08em] sm:inline-flex"
                  style={{
                    backgroundColor: "var(--cat-imp-bg)",
                    color: "var(--cat-imp-text)",
                  }}
                >
                  Admin Console
                </span>
              </div>
              <p
                className="truncate font-mono text-[10px] font-medium leading-tight"
                style={{ color: "var(--text-tertiary)" }}
              >
                {profile.locationShort} &bull; Live Sync
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <span
              className="hidden items-center gap-1.5 rounded-full px-3 py-1.5 font-mono text-[11px] font-semibold md:inline-flex"
              style={{
                backgroundColor: "var(--queue-pill-bg)",
                color: isLight ? "#047857" : "#6EE7B7",
              }}
            >
              <Radio size={13} strokeWidth={2.2} aria-hidden="true" />
              <span>Cross-Tab Sync</span>
            </span>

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

            <Link
              href="/"
              className="cta-primary spatial-focus inline-flex h-11 shrink-0 items-center justify-center gap-1.5 rounded-full px-3 text-xs font-semibold whitespace-nowrap sm:px-4 sm:text-[13px]"
            >
              <ArrowLeft size={15} strokeWidth={2.2} aria-hidden="true" />
              <span>View Site</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content Layout: Desktop Sidebar + Active Console Panel */}
      <div className="mx-auto grid w-full max-w-[1380px] flex-1 grid-cols-1 gap-5 px-3 pb-28 pt-5 sm:px-5 sm:pt-7 lg:grid-cols-[260px_minmax(0,1fr)] lg:pb-12 xl:px-6">
        {/* Desktop Sidebar Navigation */}
        <aside
          aria-label="Admin sections"
          className="hidden lg:block"
        >
          <div className="glass-1 sticky top-24 flex flex-col gap-1.5 rounded-[22px] p-3">
            <p
              className="px-3 pb-1 pt-1 font-mono text-[10px] font-bold uppercase tracking-[0.14em]"
              style={{ color: "var(--text-tertiary)" }}
            >
              Management
            </p>
            {ADMIN_NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => {
                    if (item.id !== "quicksend") {
                      setQuickSendPrefill(null);
                    }
                    setActiveTab(item.id);
                  }}
                  className="spatial-focus relative flex min-h-12 w-full cursor-pointer items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5 text-left transition-colors"
                  style={{
                    color: isActive ? "#FFFFFF" : "var(--text-secondary)",
                  }}
                >
                  {isActive ? (
                    <motion.span
                      layoutId="admin-sidebar-active"
                      transition={pillTransition}
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 rounded-2xl"
                      style={{
                        background: "var(--grad-brand)",
                        boxShadow: "0 10px 24px -8px rgba(14, 165, 233, 0.52)",
                      }}
                    />
                  ) : null}
                  <span className="relative z-10 flex min-w-0 items-center gap-2.5">
                    <Icon
                      size={18}
                      strokeWidth={isActive ? 2.2 : 1.85}
                      className="shrink-0"
                      aria-hidden="true"
                    />
                    <span className="truncate text-[13px] font-semibold">
                      {item.sidebarLabel}
                    </span>
                  </span>
                  {item.id === "review" && unreadFeedbackCount > 0 ? (
                    <span
                      className="relative z-10 inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 font-mono text-[10px] font-bold tabular-nums"
                      style={{
                        backgroundColor: isActive
                          ? "rgba(255,255,255,0.26)"
                          : "rgba(245, 158, 11, 0.18)",
                        color: isActive
                          ? "#FFFFFF"
                          : isLight
                            ? "#B45309"
                            : "#FBBF24",
                      }}
                    >
                      {unreadFeedbackCount}
                    </span>
                  ) : null}
                  {item.id === "appointments" && pendingCount > 0 ? (
                    <span
                      className="relative z-10 inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 font-mono text-[10px] font-bold tabular-nums"
                      style={{
                        backgroundColor: isActive
                          ? "rgba(255,255,255,0.26)"
                          : "rgba(245, 158, 11, 0.18)",
                        color: isActive
                          ? "#FFFFFF"
                          : isLight
                            ? "#B45309"
                            : "#FBBF24",
                      }}
                    >
                      {pendingCount}
                    </span>
                  ) : null}
                </button>
              );
            })}

            <div
              className="mt-2 rounded-2xl p-3"
              style={{
                backgroundColor: "var(--surface-inset-bg)",
                borderTop: "1px solid var(--surface-hairline)",
              }}
            >
              <p
                className="font-mono text-[10px] font-bold uppercase tracking-[0.1em]"
                style={{ color: "var(--accent-indigo)" }}
              >
                Demo Mode
              </p>
              <p
                className="mt-1 text-[11px] leading-relaxed"
                style={{ color: "var(--text-secondary)" }}
              >
                Open <span className="font-mono font-semibold">/</span> in a
                second tab to watch live queue, prices, slots, and bookings
                update instantly.
              </p>
            </div>
          </div>
        </aside>

        {/* Active Panel */}
        <main className="flex min-w-0 flex-col gap-5">
          <div className="flex flex-col gap-1">
            <h1
              className="text-[24px] font-bold leading-tight tracking-[-0.025em] sm:text-[30px]"
              style={{ color: "var(--text-primary)" }}
            >
              {activeNav.label}
            </h1>
            <p
              className="text-sm leading-relaxed"
              style={{ color: "var(--text-secondary)" }}
            >
              {activeNav.description}
            </p>
          </div>

          <AnimatePresence initial={false}>
            {storageWarning ? (
              <motion.div
                key="storage-quota-warning"
                role="alert"
                initial={reduced ? false : { opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? undefined : { opacity: 0, y: -6 }}
                transition={reduced ? INSTANT : { duration: 0.18, ease: EASE }}
                className="flex items-start justify-between gap-3 rounded-[18px] p-3.5 sm:items-center sm:p-4"
                style={{
                  backgroundColor: isLight
                    ? "rgba(245, 158, 11, 0.14)"
                    : "rgba(245, 158, 11, 0.18)",
                  borderTop: "1px solid rgba(251, 191, 36, 0.45)",
                  color: isLight ? "#92400E" : "#FDE68A",
                }}
              >
                <div className="flex min-w-0 items-start gap-2.5 sm:items-center">
                  <AlertTriangle
                    size={18}
                    strokeWidth={2.2}
                    className="mt-0.5 shrink-0 sm:mt-0"
                    aria-hidden="true"
                  />
                  <p className="text-xs font-medium leading-relaxed sm:text-[13px]">
                    {storageWarning}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={dismissStorageWarning}
                  aria-label="Dismiss storage warning"
                  className="spatial-focus inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full"
                  style={{
                    backgroundColor: "rgba(245, 158, 11, 0.18)",
                    color: "inherit",
                  }}
                >
                  <X size={16} strokeWidth={2.2} aria-hidden="true" />
                </button>
              </motion.div>
            ) : null}
          </AnimatePresence>

          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={activeTab}
              initial={reduced ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? undefined : { opacity: 0, y: -6 }}
              transition={reduced ? INSTANT : { duration: 0.2, ease: EASE }}
              className="min-w-0"
            >
              {activeTab === "overview" ? (
                <AdminOverviewTab
                  onOpenAppointments={() => setActiveTab("appointments")}
                />
              ) : activeTab === "appointments" ? (
                <AdminAppointmentsTab onQuickSend={handleQuickSendPrefill} />
              ) : activeTab === "rates" ? (
                <AdminRateCardTab />
              ) : activeTab === "gallery" ? (
                <AdminSmileGalleryTab />
              ) : activeTab === "quicksend" ? (
                <AdminQuickSendTab prefill={quickSendPrefill} />
              ) : activeTab === "review" ? (
                <AdminReviewInboxTab />
              ) : activeTab === "voice" ? (
                <AdminVoiceLeadsTab />
              ) : (
                <AdminSettingsTab />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Mobile / Tablet Bottom Glass Dock (360px safe: 8 tabs, swipeable, each >= 44px) */}
      <nav
        aria-label="Mobile admin navigation"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden"
      >
        <div className="glass-2 pointer-events-auto flex w-full max-w-[460px] snap-x items-center gap-0.5 overflow-x-auto rounded-full p-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {ADMIN_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? "page" : undefined}
                onClick={() => {
                  if (item.id !== "quicksend") {
                    setQuickSendPrefill(null);
                  }
                  setActiveTab(item.id);
                }}
                className="spatial-focus relative flex min-h-11 w-[44px] shrink-0 cursor-pointer snap-center flex-col items-center justify-center gap-0.5 rounded-full px-0.5 py-1 transition-colors sm:w-auto sm:min-w-[52px]"
                style={{
                  color: isActive ? "#FFFFFF" : "var(--text-secondary)",
                }}
              >
                {isActive ? (
                  <motion.span
                    layoutId="admin-dock-active"
                    transition={pillTransition}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-full"
                    style={{
                      background: "var(--grad-brand)",
                      boxShadow: "0 6px 18px -5px rgba(14, 165, 233, 0.5)",
                    }}
                  />
                ) : null}
                <span className="relative z-10 inline-flex shrink-0">
                  <Icon
                    size={17}
                    strokeWidth={isActive ? 2.2 : 1.8}
                    aria-hidden="true"
                  />
                  {item.id === "review" && unreadFeedbackCount > 0 ? (
                    <span
                      aria-hidden="true"
                      className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full border-2 border-white/70"
                      style={{
                        backgroundColor: "#F59E0B",
                        boxShadow: "0 1px 4px rgba(245,158,11,0.6)",
                      }}
                    />
                  ) : null}
                </span>
                <span className="relative z-10 max-w-full truncate text-[10px] font-semibold leading-none">
                  {item.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
