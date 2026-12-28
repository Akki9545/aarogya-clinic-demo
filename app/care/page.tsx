import type { Metadata } from "next";
import { CareGuidePage } from "@/components/CareGuidePage";

export const metadata: Metadata = {
  title: "Post-Op Care Guide | Aarogya Dental & Implant Studio",
  description:
    "Tri-lingual post-operative care guide (English, Marathi, Hindi) for Aarogya Dental & Implant Studio, Dharampeth, Nagpur — recovery steps, don'ts, and emergency signs after extraction, root canal, implant, or scaling.",
};

/**
 * Tri-lingual post-operative care route (`/care?procedure=<key>&lang=<code>`).
 * Server page exporting route-scoped metadata; the interactive shell is a
 * client component (hydration-safe, synced with the live clinic store).
 */
export default function CarePage() {
  return <CareGuidePage />;
}
