import type { Metadata } from "next";
import { AdminConsole } from "@/components/admin/AdminConsole";

export const metadata: Metadata = {
  title: "Clinic Admin | Aarogya Dental & Implant Studio",
  description:
    "Internal live queue, appointment management, tri-lingual rate card, and clinic settings console.",
  robots: {
    index: false,
    follow: false,
  },
};

/**
 * Internal Clinic Management Admin Console route (`/admin`).
 * Marked non-indexable for search engines.
 */
export default function AdminPage() {
  return <AdminConsole />;
}
