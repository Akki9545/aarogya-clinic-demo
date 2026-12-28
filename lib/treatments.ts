/**
 * Hero cockpit constants for Aarogya Dental & Implant Studio.
 * Defines the four interactive Treatment Overview presets, regulatory doctor
 * credentials, recovery trend series, and live schedule slots.
 */

/** Supported interactive treatment identifiers on the hero centerpiece stage. */
export type TreatmentId = "implants" | "rct" | "aligners" | "cbct";

/** Metadata and floating telemetry values for one Treatment Overview preset. */
export interface HeroTreatment {
  /** Stable identifier used for state, tabs, and SVG selection. */
  id: TreatmentId;
  /** Short clinical protocol code displayed in the stage header. */
  code: string;
  /** Primary selector card title. */
  title: string;
  /** Concise clinical descriptor rendered under the title. */
  subtitle: string;
  /** Short duration string shown in both selector dock and overlay pill. */
  procedureTime: string;
  /** Highlight guarantee or key patient benefit badge. */
  badge: string;
  /** Comfort/anesthesia protocol displayed in the floating telemetry pill. */
  comfortProtocol: string;
  /** Documented clinical success or accuracy metric. */
  successRate: string;
  /** Accessible description of the geometric anatomical diagram. */
  diagramLabel: string;
  /** Subtle focal coordinate readout displayed on the stage footer line. */
  stageCaption: string;
}

/** Interactive appointment slot pill shown in the Today's Schedule card. */
export interface ScheduleSlot {
  /** Stable slot identifier. */
  id: string;
  /** Primary display label matching booking flow copy. */
  label: string;
  /** Secondary day/window descriptor. */
  windowNote: string;
}

/** Lead clinician credentials displayed for regulatory transparency. */
export const DOCTOR_CREDENTIALS = {
  initials: "RD",
  name: "Dr. Rohan Deshmukh",
  qualification: "MDS — Endodontics & Implantology",
  registration: "Reg. No. A-18492-MH • 11+ Years Experience",
  timings: "Mon–Sat: 10:00 AM – 2:00 PM, 5:00 PM – 8:30 PM",
} as const;

/** Four interactive treatment presets for the hero centerpiece stage and dock. */
export const HERO_TREATMENTS: readonly HeroTreatment[] = [
  {
    id: "implants",
    code: "IMP-TI-01",
    title: "Dental Implants",
    subtitle: "Titanium Guided Implant",
    procedureTime: "45 mins",
    badge: "Lifetime Warranty",
    comfortProtocol: "Micro-Laser Anesthesia",
    successRate: "99.2%",
    diagramLabel:
      "Cross-sectional diagnostic illustration of a guided titanium dental implant seated in alveolar bone beneath a ceramic crown.",
    stageCaption: "Axial Guide • Grade-5 Titanium Fixture • Osseointegration Map",
  },
  {
    id: "rct",
    code: "RCT-EN-02",
    title: "Painless Root Canal",
    subtitle: "Single-Sitting Rotary RCT",
    procedureTime: "35 mins",
    badge: "99% Pain-Free",
    comfortProtocol: "Computerized Local Block",
    successRate: "98.8%",
    diagramLabel:
      "Cross-sectional molar diagram highlighting cleaned rotary root canals and sealed apex comfort zone.",
    stageCaption: "Dual-Root Canal Trace • Apex Locator Lock • Bioceramic Seal",
  },
  {
    id: "aligners",
    code: "ALN-3D-03",
    title: "Smile Design & Aligners",
    subtitle: "3D Digital Invisible Aligners",
    procedureTime: "20 mins scan",
    badge: "Custom Fit",
    comfortProtocol: "Zero-Putty Optical Scan",
    successRate: "97.6%",
    diagramLabel:
      "Digital dental arch diagram with a translucent aligner overlay and orthodontic landmark control points.",
    stageCaption: "Optical Arch Mesh • 0.15 mm Precision • Tray Staging",
  },
  {
    id: "cbct",
    code: "CBC-XR-04",
    title: "Digital 3D CBCT Scan",
    subtitle: "Low-Radiation Jaw Imaging",
    procedureTime: "10 mins",
    badge: "Instant Report",
    comfortProtocol: "Ultra-Low-Dose Pulse",
    successRate: "99.6%",
    diagramLabel:
      "Concentric CBCT imaging gantry rings projecting axial, coronal, and sagittal slice planes across a geometric jaw contour.",
    stageCaption: "360° Gantry Sweep • 3-Plane Volume • Same-Visit Review",
  },
] as const;

/** Six-month upward patient recovery satisfaction percentage trend. */
export const RECOVERY_TREND: number[] = [
  93.4, 94.2, 94.9, 95.8, 96.7, 97.4, 98.1, 98.6,
];

/** Axis labels corresponding to the start, midpoint, and latest trend period. */
export const RECOVERY_AXIS_LABELS = ["May", "Aug", "Now"] as const;

/** Next three available booking slots rendered in Today's Schedule. */
export const SCHEDULE_SLOTS: readonly ScheduleSlot[] = [
  {
    id: "today-1730",
    label: "Today 5:30 PM",
    windowNote: "Evening OPD",
  },
  {
    id: "today-1815",
    label: "Today 6:15 PM",
    windowNote: "Evening OPD",
  },
  {
    id: "tomorrow-1030",
    label: "Tomorrow 10:30 AM",
    windowNote: "Morning OPD",
  },
] as const;
