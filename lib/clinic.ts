/**
 * Shared shell constants for Aarogya Dental & Implant Studio.
 * Contains navigation definitions, brand identity, and placeholder
 * live-queue copy used by the SpatialShell chrome.
 */

/** Valid section IDs anchored on the primary single-page canvas. */
export type SectionId =
  | "overview"
  | "emi"
  | "rates"
  | "care"
  | "book"
  | "location";

/** Definition of a navigation item shared by the desktop rail and mobile dock. */
export interface NavItem {
  /** Target section DOM id without the leading hash. */
  id: SectionId;
  /** Short label rendered in tooltips and the mobile dock. */
  label: string;
  /** Accessible full description for screen readers. */
  ariaLabel: string;
  /** Placeholder preview label shown on the Step 2 shell canvas. */
  slotLabel: string;
  /** Subtle slot subtitle shown on the Step 2 shell canvas. */
  slotNote: string;
}

/** Brand and contact constants rendered in the floating top bar. */
export const CLINIC_INFO = {
  name: "Aarogya Dental",
  fullName: "Aarogya Dental & Implant Studio",
  location: "Dharampeth, Nagpur",
  phoneDisplay: "+91 95452 54085",
  phoneHref: "tel:+919545254085",
  queueText: "Live Queue: 2 Patients • ~10m wait",
} as const;

/** Ordered navigation items matching the six spatial canvas slots. */
export const NAV_ITEMS: readonly NavItem[] = [
  {
    id: "overview",
    label: "Overview",
    ariaLabel: "Jump to Overview section",
    slotLabel: "Overview",
    slotNote: "Hero viewport, studio introduction, and primary telemetry dock.",
  },
  {
    id: "emi",
    label: "EMI",
    ariaLabel: "Jump to EMI Calculator section",
    slotLabel: "EMI Simulator",
    slotNote: "Interactive treatment installment and tenure planning module.",
  },
  {
    id: "rates",
    label: "Rates",
    ariaLabel: "Jump to Rate Card section",
    slotLabel: "Rate Card",
    slotNote: "Transparent clinical procedure pricing and implant packages.",
  },
  {
    id: "care",
    label: "Care",
    ariaLabel: "Jump to Care Protocols section",
    slotLabel: "Care Protocols",
    slotNote: "Sterilization standards, digital diagnostics, and comfort care.",
  },
  {
    id: "book",
    label: "Book",
    ariaLabel: "Jump to Book Slot section",
    slotLabel: "Book Slot",
    slotNote: "Same-day appointment scheduling and consultation confirmation.",
  },
  {
    id: "location",
    label: "Map",
    ariaLabel: "Jump to Location and Map section",
    slotLabel: "Location & Map",
    slotNote: "Dharampeth studio directions, parking guidance, and hours.",
  },
] as const;
