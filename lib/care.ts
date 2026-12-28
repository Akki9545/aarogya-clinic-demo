/**
 * Shared constants and treatment-volume data for the Step 6 TrustCareBento
 * section (#care) at Aarogya Dental & Implant Studio.
 */

/** Monthly smiles restored entry powering the 6-month BarLabelsChart. */
export interface MonthlySmilesPoint {
  /** Short uppercase 3-letter month label rendered under each bar. */
  month: string;
  /** Number of patients/smiles restored during the month. */
  value: number;
}

/** Eyebrow copy displayed above the #care bento heading. */
export const CARE_EYEBROW = "HOSPITAL-GRADE HYGIENE • PATIENT TRUST";

/** Initial care appreciation count before user taps LiquidHeart. */
export const CARE_INITIAL_COUNT = 1248;

/** Fill stages supported by the interactive LiquidHeart meter. */
export const CARE_HEART_STAGES = 4;

/** Staged fill percentages cycled on each LiquidHeart tap (pre-filled at 68%). */
export const CARE_HEART_FILL_LEVELS: readonly number[] = [68, 84, 100, 38] as const;

/** European Class-B sterilization compliance index percentage. */
export const CARE_STERILIZATION_INDEX = 99.4;

/** Year-over-year growth trend pill shown in Card 3. */
export const CARE_YOY_LABEL = "+28% YoY";

/** Three hygiene and post-op trust micro-pills rendered in Card 1. */
export const CARE_TRUST_PILLS = [
  "Class-B Autoclave",
  "Sealed Single-Use Kits",
  "Post-Op WhatsApp Check-In",
] as const;

/** Six months of verified restorative and preventive clinic volume. */
export const MONTHLY_SMILES_DATA: readonly MonthlySmilesPoint[] = [
  { month: "JUL", value: 118 },
  { month: "AUG", value: 132 },
  { month: "SEP", value: 141 },
  { month: "OCT", value: 149 },
  { month: "NOV", value: 162 },
  { month: "DEC", value: 174 },
] as const;

/** Cumulative sum of the six-month volume series for the summary readout. */
export const MONTHLY_SMILES_TOTAL = MONTHLY_SMILES_DATA.reduce(
  (sum, item) => sum + item.value,
  0,
);
