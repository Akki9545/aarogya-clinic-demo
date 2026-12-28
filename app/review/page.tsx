import type { Metadata } from "next";
import { ReviewShell } from "@/components/ReviewShell";

export const metadata: Metadata = {
  title: "Share Your Visit | Aarogya Dental & Implant Studio",
  description:
    "Rate your recent visit at Aarogya Dental & Implant Studio, Dharampeth, Nagpur. Post a public Google review or share private feedback directly with the clinic team.",
  robots: {
    index: false,
    follow: false,
  },
};

/**
 * Smart Google Review Shield route (`/review`).
 * Server component exporting route-scoped `robots: noindex, nofollow`; the
 * interactive shield body is a client component (`ReviewShell`) that reads
 * the live clinic profile from the shared store, so the page stays
 * hydration-clean and cross-tab synced.
 */
export default function ReviewPage() {
  return <ReviewShell />;
}
