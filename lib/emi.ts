/**
 * Shared constants and pure calculation helpers for the Step 4
 * Treatment Cost & 0% EMI Simulator.
 */

import { buildSafeWhatsAppHref, sanitizeStoredText } from "@/lib/security";

/** Slider numeric bounds in INR. */
export const EMI_RANGE = {
  min: 3000,
  max: 60000,
  step: 500,
  defaultAmount: 28000,
  defaultTenureMonths: 6,
} as const;

/** Quick treatment preset displayed as tactile pills above the slider. */
export interface TreatmentPreset {
  /** Stable identifier for React keys and active state checks. */
  id: string;
  /** Patient-facing treatment title. */
  label: string;
  /** Preset estimate in INR matching the slider step. */
  amount: number;
}

/** Four core treatment presets mapping directly onto the slider scale. */
export const TREATMENT_PRESETS: readonly TreatmentPreset[] = [
  { id: "rct", label: "Painless Root Canal", amount: 4500 },
  { id: "crown", label: "Zirconia Crown", amount: 9500 },
  { id: "implant", label: "Dental Implant", amount: 28000 },
  { id: "aligners", label: "Invisible Aligners", amount: 54000 },
] as const;

/** Supported 0% interest installment options (0 represents Full Pay). */
export interface EmiTenureOption {
  /** Number of monthly installments, or 0 for Full Pay. */
  months: number;
  /** Label shown inside the segmented pill control. */
  label: string;
  /** Human-readable description for WhatsApp summaries and captions. */
  summaryLabel: string;
}

/** Segmented glass tenure selector choices. */
export const EMI_TENURES: readonly EmiTenureOption[] = [
  { months: 0, label: "Full Pay", summaryLabel: "Full Pay (single payment)" },
  { months: 3, label: "3 Mo", summaryLabel: "3 Months (0% Clinic EMI)" },
  { months: 6, label: "6 Mo", summaryLabel: "6 Months (0% Clinic EMI)" },
  { months: 9, label: "9 Mo", summaryLabel: "9 Months (0% Clinic EMI)" },
  { months: 12, label: "12 Mo", summaryLabel: "12 Months (0% Clinic EMI)" },
] as const;

/** Optional diagnostic bundle add-on displayed with PriceDropTag. */
export const PREVENTIVE_BUNDLE = {
  title: "Preventive Care Bundle (Diagnostic Scan + Scaling)",
  subtitle: "Low-radiation 3D diagnostic imaging paired with ultrasonic scaling & polish.",
  originalPrice: 2500,
  discountedPrice: 1950,
  savings: 550,
} as const;

/** Clinic WhatsApp endpoint used for sharing the estimated plan. */
export const WHATSAPP_NUMBER = "919545254085";

/** Format a whole INR amount using Indian digit grouping and the rupee symbol. */
export function formatINR(amount: number): string {
  return `\u20B9${Math.round(amount).toLocaleString("en-IN")}`;
}

/** Parameters needed to generate the pre-filled WhatsApp plan inquiry URL. */
export interface PlanWhatsAppParams {
  /** Treatment slider amount in INR (excluding optional bundle). */
  treatmentAmount: number;
  /** Matching treatment preset label when the slider matches a preset. */
  presetLabel: string | null;
  /** Whether the preventive CBCT + Scaling bundle is included. */
  includeBundle: boolean;
  /** Selected EMI tenure in months (0 = Full Pay). */
  tenureMonths: number;
  /** Combined payable total in INR. */
  totalAmount: number;
  /** Rounded monthly EMI in INR (0 or equal to total when Full Pay). */
  monthlyEmi: number;
  /** Optional live clinic WhatsApp digits from the shared store. */
  whatsappNumber?: string;
  /** Optional live studio full name from the shared store. */
  clinicName?: string;
}

/** Build the encoded WhatsApp deep link containing the user's selected plan. */
export function buildPlanWhatsAppHref({
  treatmentAmount,
  presetLabel,
  includeBundle,
  tenureMonths,
  totalAmount,
  monthlyEmi,
  whatsappNumber = WHATSAPP_NUMBER,
  clinicName = "Aarogya Dental & Implant Studio",
}: PlanWhatsAppParams): string {
  const cleanClinic =
    sanitizeStoredText(clinicName, 100) || "Aarogya Dental & Implant Studio";
  const treatmentLine = presetLabel
    ? `${presetLabel} (${formatINR(treatmentAmount)})`
    : `Custom Treatment Estimate (${formatINR(treatmentAmount)})`;

  const bundleLine = includeBundle
    ? `Included — ${PREVENTIVE_BUNDLE.title} (${formatINR(PREVENTIVE_BUNDLE.discountedPrice)}, saved ${formatINR(PREVENTIVE_BUNDLE.savings)})`
    : "Not included";

  const tenureOption =
    EMI_TENURES.find((option) => option.months === tenureMonths) ?? EMI_TENURES[0];

  const installmentLine =
    tenureMonths === 0
      ? `Total Payable: ${formatINR(totalAmount)}`
      : `Estimated Monthly EMI: ${formatINR(monthlyEmi)} / mo (0% interest, zero processing fee)`;

  const message = [
    `Hello ${cleanClinic},`,
    "I would like details on this treatment plan from your EMI estimator:",
    "",
    `Treatment: ${treatmentLine}`,
    `Preventive Bundle: ${bundleLine}`,
    `Total Value: ${formatINR(totalAmount)}`,
    `Plan: ${tenureOption.summaryLabel}`,
    installmentLine,
    "",
    "Please confirm consultation availability.",
  ].join("\n");

  return buildSafeWhatsAppHref(whatsappNumber, WHATSAPP_NUMBER, message);
}
