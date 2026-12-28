import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { BookingLocationDock } from "@/components/BookingLocationDock";
import { TrustCareBento } from "@/components/TrustCareBento";
import { SpatialShell } from "@/components/SpatialShell";

export const metadata: Metadata = {
  title: "Post-Visit Care Guide | Aarogya Dental & Implant Studio",
  description:
    "Scan-to-open care guide for Aarogya Dental & Implant Studio, Dharampeth, Nagpur — post-operative instructions, appointment follow-ups, and next-slot booking.",
};

/**
 * Focused care-guide surface targeted by the A4 prescription-pad QR stickers
 * (and the dual-QR standee's care label). Renders the TrustCareBento section
 * plus the booking dock so a scanning patient lands on guidance + a slot CTA.
 */
export default function CarePage() {
  return (
    <SpatialShell>
      <div className="flex flex-col gap-5 sm:gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/"
            className="spatial-focus inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 py-2.5 text-[13px] font-semibold"
            style={{
              backgroundColor: "var(--pill-track-bg)",
              borderTop: "1px solid var(--pill-track-spec)",
              color: "var(--text-primary)",
            }}
          >
            <ArrowLeft size={15} strokeWidth={2} aria-hidden="true" />
            Back to full site
          </Link>
          <span
            className="rounded-full px-3 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em]"
            style={{
              backgroundColor: "var(--surface-inset-bg)",
              color: "var(--text-tertiary)",
            }}
          >
            Scanned from prescription pad
          </span>
        </div>

        <TrustCareBento />
        <BookingLocationDock />
      </div>
    </SpatialShell>
  );
}
