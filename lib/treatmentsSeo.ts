/**
 * Structured SEO catalog, dynamic rate-card lookup helpers, and strict
 * XSS-safe JSON-LD serializer for the four flagship clinical treatment pages
 * at `/treatments/[slug]`.
 *
 * Strictly zero emojis. All live pricing, clinic identity, phone numbers, and
 * compliance flags are resolved dynamically via `ClinicStoreProvider` at
 * render time so `/admin` updates propagate immediately across every route.
 */

import type { BookingTreatment } from "@/lib/booking";
import type { ClinicProcedure } from "@/lib/clinicStore";
import type { CareProcedureKey } from "@/lib/postOpGuides";
import { isSafeHttpUrl } from "@/lib/security";
import type { TreatmentId } from "@/lib/treatments";

/** Valid URL slugs for the four statically generated treatment SEO pages. */
export type TreatmentSlug =
  | "dental-implants"
  | "painless-root-canal"
  | "smile-design-aligners"
  | "digital-3d-cbct-scan";

/** Single clinical protocol step rendered on a treatment detail page. */
export interface TreatmentProcedureStep {
  /** Concise step heading. */
  step: string;
  /** Patient-friendly explanation of what happens in this phase. */
  detail: string;
}

/** Single patient FAQ entry rendered in the accordion and FAQPage JSON-LD. */
export interface TreatmentFaq {
  /** Patient question text. */
  q: string;
  /** Accurate, reassuring clinical answer text. */
  a: string;
}

/** Complete structured SEO and clinical entry for one flagship treatment. */
export interface TreatmentSeoEntry {
  /** URL segment for `/treatments/[slug]`. */
  slug: TreatmentSlug;
  /** Matching hero showcase treatment identifier. */
  treatmentId: TreatmentId;
  /** Short clinical protocol code (e.g. "IMP-TI-01"). */
  code: string;
  /** Primary display title. */
  title: string;
  /** Compact title used in navigation drawer, footer, and 3-card switcher. */
  shortTitle: string;
  /** SEO `<title>` tag value. */
  seoTitle: string;
  /** SEO meta description value. */
  seoDescription: string;
  /** Concise summary rendered in the treatment hero card. */
  heroSummary: string;
  /** Typical chairside duration badge copy. */
  durationLabel: string;
  /** Expected number of visits badge copy. */
  visitsLabel: string;
  /** Comfort/anesthesia protocol highlight. */
  comfortProtocol: string;
  /** Clinical precision or success metric readout. */
  successRate: string;
  /** Highlight badge copy. */
  badge: string;
  /** Schema.org `MedicalProcedureType` value for structured data. */
  schemaProcedureType: "SurgicalProcedure" | "NoninvasiveProcedure";
  /** Patient scenarios best suited for this treatment. */
  idealFor: readonly string[];
  /** 4-5 concise clinical protocol steps. */
  procedureSteps: readonly TreatmentProcedureStep[];
  /** 4-5 realistic Indian patient FAQs (pain, visits, longevity, EMI). */
  faqs: readonly TreatmentFaq[];
  /** Matching key in `lib/postOpGuides.ts`, or `null` when not applicable. */
  relatedCareKey: CareProcedureKey | null;
  /** Exact treatment option value used in `BookingLocationDock.tsx`. */
  bookingTreatmentValue: BookingTreatment;
  /** Keyword matched case-insensitively against live `clinicStore.procedures`. */
  rateKeyword: string;
  /** Label shown when `rateKeyword` falls back to consultation fee. */
  fallbackFeeNote: string;
  /** Accessible description passed to `TreatmentArtwork`. */
  diagramLabel: string;
  /** Subtle stage footer caption under the artwork. */
  stageCaption: string;
  /** Pre-operative preparation note for MedicalProcedure JSON-LD. */
  schemaPreparation: string;
  /** Post-treatment follow-up note for MedicalProcedure JSON-LD. */
  schemaFollowup: string;
}

/** Result of resolving a live rate-card procedure for a treatment page. */
export interface TreatmentFeeMatch {
  /** Matching visible procedure from `clinicStore.procedures`, or `null`. */
  procedure: ClinicProcedure | null;
  /** True when matched by `rateKeyword`; false when using consultation fallback. */
  matchedDirectly: boolean;
}

const DEFAULT_SITE_URL = "https://example.com";

/**
 * Resolve the canonical public site origin for SEO metadata, `sitemap.ts`,
 * and `robots.ts`. Validates `NEXT_PUBLIC_SITE_URL` as http(s) and strips
 * trailing slashes.
 */
export function getSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (!raw || !isSafeHttpUrl(raw)) {
    return DEFAULT_SITE_URL;
  }
  try {
    const parsed = new URL(raw);
    return parsed.origin;
  } catch {
    return DEFAULT_SITE_URL;
  }
}

/**
 * Strictly XSS-safe JSON-LD serializer for embedding structured data inside
 * `<script type="application/ld+json">`. Escapes `<` as `\u003c` and Unicode
 * line separators so untrusted or edited strings can never break out of the
 * script tag.
 */
export function safeJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}

/** Ordered catalog of all four flagship SEO treatment pages. */
export const TREATMENTS_SEO: readonly TreatmentSeoEntry[] = [
  {
    slug: "dental-implants",
    treatmentId: "implants",
    code: "IMP-TI-01",
    title: "Dental Implants",
    shortTitle: "Dental Implants",
    seoTitle:
      "Titanium Dental Implants in Dharampeth, Nagpur | Aarogya Dental & Implant Studio",
    seoDescription:
      "CBCT-guided Grade-5 titanium dental implants in Dharampeth, Nagpur with micro-laser anesthesia, Class-B sterilization, transparent INR fees, and 0% EMI options.",
    heroSummary:
      "Permanent, CBCT-guided titanium tooth replacement designed to feel, chew, and protect adjacent bone just like a natural root.",
    durationLabel: "45 mins",
    visitsLabel: "2–3 Visits",
    comfortProtocol: "Micro-Laser Anesthesia",
    successRate: "99.2%",
    badge: "Lifetime Warranty",
    schemaProcedureType: "SurgicalProcedure",
    idealFor: [
      "Adults missing one or more teeth who want a fixed alternative to removable dentures",
      "Patients looking to avoid grinding down healthy neighbouring teeth for a traditional bridge",
      "Loose bridge or denture wearers seeking stable everyday chewing comfort",
      "Post-extraction sites requiring bone preservation and long-term jaw support",
    ],
    procedureSteps: [
      {
        step: "3D CBCT Bone & Nerve Mapping",
        detail:
          "A low-dose 3D jaw scan measures bone width, height, sinus boundaries, and nerve paths before surgery begins.",
      },
      {
        step: "Guided Digital Treatment Plan",
        detail:
          "Implant angle and depth are planned digitally so placement is conservative, predictable, and avoids unnecessary incisions.",
      },
      {
        step: "Gentle Titanium Fixture Placement",
        detail:
          "Under local anesthesia with micro-laser comfort protocols, a biocompatible Grade-5 titanium fixture is placed in about 45 minutes.",
      },
      {
        step: "Healing & Osseointegration Check",
        detail:
          "Over 8–12 weeks the titanium root bonds securely with the jawbone while routine follow-ups confirm calm healing.",
      },
      {
        step: "Custom Zirconia Crown Seating",
        detail:
          "A shade-matched, CAD/CAM-milled metal-free zirconia crown is fitted for natural bite balance and seamless aesthetics.",
      },
    ],
    faqs: [
      {
        q: "Is dental implant surgery painful?",
        a: "The procedure is performed under targeted local anesthesia so you feel gentle pressure rather than sharp pain. Most patients return to normal desk work the next day with simple prescribed medication for 2–3 days.",
      },
      {
        q: "How many clinic visits are needed from start to finish?",
        a: "Typically 2–3 planned visits: initial CBCT scan and guided placement, a brief suture and healing review, and final crown fixing once the implant integrates with your bone.",
      },
      {
        q: "How long does a titanium dental implant last?",
        a: "With daily brushing, flossing, and six-month dental check-ups, Grade-5 titanium fixtures are built to last decades and often a lifetime. The crown itself may need servicing after 12–15+ years depending on bite habits.",
      },
      {
        q: "Are monthly 0% EMI options available for dental implants?",
        a: "Yes. Patients can split implant and crown expenses into transparent monthly installments. Confirm eligibility and tenure options during consultation or preview plans in our EMI calculator.",
      },
      {
        q: "Can diabetic patients or senior citizens get dental implants?",
        a: "Well-controlled diabetic patients and older adults are routinely candidates after a quick medical review and 3D bone density check.",
      },
    ],
    relatedCareKey: "implant",
    bookingTreatmentValue: "Dental Implant",
    rateKeyword: "implant",
    fallbackFeeNote: "Consultation & CBCT evaluation before final written quote.",
    diagramLabel:
      "Cross-sectional diagnostic illustration of a guided titanium dental implant seated in alveolar bone beneath a ceramic crown.",
    stageCaption: "Axial Guide • Grade-5 Titanium Fixture • Osseointegration Map",
    schemaPreparation:
      "Low-dose 3D CBCT jaw scan, medical history review, and Class-B sterilized surgical tray preparation.",
    schemaFollowup:
      "48–72 hour comfort check, suture removal review, and 8–12 week osseointegration confirmation prior to crown seating.",
  },
  {
    slug: "painless-root-canal",
    treatmentId: "rct",
    code: "RCT-EN-02",
    title: "Painless Root Canal (RCT)",
    shortTitle: "Painless Root Canal",
    seoTitle:
      "Painless Single-Sitting Root Canal (RCT) in Nagpur | Aarogya Dental & Implant Studio",
    seoDescription:
      "Single-sitting rotary root canal treatment (RCT) in Dharampeth, Nagpur with computerized local anesthesia, electronic apex locator precision, and transparent pricing.",
    heroSummary:
      "Gentle, single-sitting rotary endodontics that relieves deep toothache, clears internal infection, and saves your natural tooth structure.",
    durationLabel: "35 mins",
    visitsLabel: "1–2 Visits",
    comfortProtocol: "Computerized Local Block",
    successRate: "98.8%",
    badge: "99% Pain-Free",
    schemaProcedureType: "SurgicalProcedure",
    idealFor: [
      "Sharp, throbbing toothache or lingering sensitivity to hot tea and cold water",
      "Deep decay reaching the inner nerve chamber causing discomfort while biting",
      "Cracked or chipped teeth exposing sensitive inner pulp tissue",
      "Swollen gums or tenderness near the root tip needing prompt infection control",
    ],
    procedureSteps: [
      {
        step: "Digital RVG Diagnosis & Comfort Block",
        detail:
          "A chairside ultra-low-dose X-ray maps the exact root curvature, followed by gentle numbing gel and computerized local anesthesia.",
      },
      {
        step: "Isolation & Conservative Access",
        detail:
          "The tooth is cleanly isolated to keep saliva away while a tiny opening preserves maximum natural enamel strength.",
      },
      {
        step: "Rotary Cleaning & Apex Locator Lock",
        detail:
          "Flexible NiTi rotary files gently shape and disinfect each canal using an electronic apex locator for sub-millimeter precision.",
      },
      {
        step: "Bioceramic 3D Root Seal",
        detail:
          "Disinfected canals are hermetically sealed with biocompatible gutta-percha and bioceramic sealer to prevent reinfection.",
      },
      {
        step: "Protective Restoration & Crown Advice",
        detail:
          "A tooth-coloured core filling seals the tooth immediately; posterior chewing teeth are protected with a zirconia crown thereafter.",
      },
    ],
    faqs: [
      {
        q: "Does a root canal really happen without pain?",
        a: "Yes. Modern topical numbing gel combined with slow, buffered local anesthesia ensures the tooth is thoroughly numb before treatment starts. Most patients describe the visit as similar to getting a routine filling.",
      },
      {
        q: "Can my root canal be completed in a single sitting?",
        a: "Uncomplicated cases are routinely completed in one 35–45 minute sitting. Teeth with severe active swelling or abscess are stabilized first and sealed calmly in a second visit.",
      },
      {
        q: "Do I always need a cap (crown) after a root canal?",
        a: "For molars and premolars that take heavy chewing force during meals, a zirconia or ceramic crown is strongly recommended so the saved tooth does not fracture over time.",
      },
      {
        q: "How long will a root-canal-treated tooth last?",
        a: "When sealed promptly with a well-fitting crown and maintained with good oral hygiene, a treated natural tooth can comfortably serve for 15–20+ years.",
      },
      {
        q: "Can I pay for RCT and zirconia crown together via EMI?",
        a: "Yes. Bundling root canal treatment with a metal-free zirconia crown qualifies for structured 0% EMI monthly plans depending on tenure.",
      },
    ],
    relatedCareKey: "rct",
    bookingTreatmentValue: "Painless Root Canal",
    rateKeyword: "root canal",
    fallbackFeeNote: "Diagnostic RVG X-ray confirms canal count and exact plan.",
    diagramLabel:
      "Cross-sectional molar diagram highlighting cleaned rotary root canals and sealed apex comfort zone.",
    stageCaption: "Dual-Root Canal Trace • Apex Locator Lock • Bioceramic Seal",
    schemaPreparation:
      "Chairside digital RVG radiograph and computerized local anesthesia block with sealed Class-B sterilized rotary instruments.",
    schemaFollowup:
      "Chew on the opposite side until numbness wears off, complete prescribed medication, and place the recommended crown promptly.",
  },
  {
    slug: "smile-design-aligners",
    treatmentId: "aligners",
    code: "ALN-3D-03",
    title: "Smile Design & Invisible Aligners",
    shortTitle: "Smile Design & Aligners",
    seoTitle:
      "Smile Design & Invisible Aligners in Dharampeth, Nagpur | Aarogya Dental & Implant Studio",
    seoDescription:
      "Custom 3D digital invisible aligners and conservative smile design in Dharampeth, Nagpur. Zero-putty optical scanning, discreet trays, and flexible EMI plans.",
    heroSummary:
      "Discreet, removable clear aligner therapy planned with zero-putty 3D scanning to straighten crowding, gaps, and bite alignment comfortably.",
    durationLabel: "20 mins scan",
    visitsLabel: "Every 4–6 Weeks",
    comfortProtocol: "Zero-Putty Optical Scan",
    successRate: "97.6%",
    badge: "Custom Fit",
    schemaProcedureType: "NoninvasiveProcedure",
    idealFor: [
      "Working professionals and students wanting discreet alignment without metal braces",
      "Mild to moderate crowding, spacing, rotated front teeth, or midline gaps",
      "Adults experiencing orthodontic relapse years after wearing earlier braces",
      "Patients combining gentle alignment with conservative whitening or ceramic veneers",
    ],
    procedureSteps: [
      {
        step: "Zero-Putty 3D Optical Arch Scan",
        detail:
          "A fast intraoral camera captures a high-precision 3D model of your teeth in minutes without messy impression trays.",
      },
      {
        step: "Digital Smile & Movement Simulation",
        detail:
          "Review staged tooth movements, estimated duration, and projected arch symmetry before approving tray fabrication.",
      },
      {
        step: "Custom Clear Aligner Fabrication",
        detail:
          "Trimmed, medical-grade BPA-free translucent trays are manufactured in sequence for smooth gum-line comfort.",
      },
      {
        step: "Wear, Progress Checks & Refinements",
        detail:
          "Wear aligners 20–22 hours daily, switching sets on schedule with brief progress check-ins every 4–6 weeks.",
      },
      {
        step: "Retainers to Lock Your Smile",
        detail:
          "Once final alignment completes, custom clear retainers maintain your new tooth positions comfortably overnight.",
      },
    ],
    faqs: [
      {
        q: "Are invisible aligners painful or uncomfortable?",
        a: "There are no sharp metal brackets or wires to irritate cheeks. You will feel mild, snug pressure for 1–2 days each time you move to a new tray stage, confirming gentle tooth movement.",
      },
      {
        q: "How long does smile alignment usually take?",
        a: "Minor spacing or relapse cases may finish in 4–6 months, while moderate crowding or bite adjustments typically take 9–14 months depending on daily wear discipline.",
      },
      {
        q: "How often do I need to visit the clinic?",
        a: "Most aligner patients only drop in every 4–6 weeks for a quick 10-minute progress check, making it convenient for busy work schedules and outstation travel.",
      },
      {
        q: "Will the results last permanently after treatment?",
        a: "Yes, provided you wear your custom clear retainers as advised after completing the final tray stage. Retainers keep teeth from slowly drifting back.",
      },
      {
        q: "Are 0% EMI plans available for full aligner packages?",
        a: "Yes. Aligner treatment is commonly split into easy monthly installments over 6–12 months. Exact quotes are shared after your 3D digital scan.",
      },
    ],
    relatedCareKey: null,
    bookingTreatmentValue: "Aligners",
    rateKeyword: "aligner",
    fallbackFeeNote: "Starts with specialist consultation and 3D scan review; custom aligner quote follows assessment.",
    diagramLabel:
      "Digital dental arch diagram with a translucent aligner overlay and orthodontic landmark control points.",
    stageCaption: "Optical Arch Mesh • 0.15 mm Precision • Tray Staging",
    schemaPreparation:
      "Routine oral health check, scaling if indicated, and zero-putty 3D optical arch scanning prior to tray simulation.",
    schemaFollowup:
      "Check-ins every 4–6 weeks during active staging and overnight clear retainer wear after completion.",
  },
  {
    slug: "digital-3d-cbct-scan",
    treatmentId: "cbct",
    code: "CBC-XR-04",
    title: "Digital 3D CBCT Scan",
    shortTitle: "Digital 3D CBCT Scan",
    seoTitle:
      "Low-Dose Digital 3D CBCT Dental Scan in Nagpur | Aarogya Dental & Implant Studio",
    seoDescription:
      "Instant ultra-low-dose 3D CBCT jaw and bone imaging in Dharampeth, Nagpur for implant planning, impacted wisdom teeth, and root canal diagnostics.",
    heroSummary:
      "Ultra-low-dose, 360-degree cone-beam CT imaging producing crisp axial, coronal, and sagittal views of jawbone, roots, and nerves in minutes.",
    durationLabel: "10 mins",
    visitsLabel: "Single Visit",
    comfortProtocol: "Ultra-Low-Dose Pulse",
    successRate: "99.6%",
    badge: "Instant Report",
    schemaProcedureType: "NoninvasiveProcedure",
    idealFor: [
      "Pre-surgical 3D bone density and nerve proximity mapping before dental implants",
      "Locating hidden extra canals, root fractures, or persistent infections prior to RCT",
      "Impacted wisdom tooth evaluation relative to the mandibular nerve canal",
      "Sinus boundary, cyst, or unexplained jaw-pain diagnostic reviews",
    ],
    procedureSteps: [
      {
        step: "Quick Safety & Metal Check",
        detail:
          "Spectacles, earrings, and removable metallic items are set aside, and a protective lead apron is fitted in seconds.",
      },
      {
        step: "Open-Architecture Positioning",
        detail:
          "Stand or sit comfortably in an open, non-claustrophobic gantry using a gentle chin rest — no enclosed tunnel required.",
      },
      {
        step: "Low-Dose 360° Pulsed Scan",
        detail:
          "A single quiet 10–15 second sweep captures high-resolution volumetric data using targeted pulse radiation control.",
      },
      {
        step: "Same-Visit 3-Plane Walkthrough",
        detail:
          "Your clinician reviews axial, coronal, and sagittal slices directly on screen with you so treatment decisions stay crystal clear.",
      },
    ],
    faqs: [
      {
        q: "Is a 3D CBCT scan painful or claustrophobic?",
        a: "Not at all. The scan is completely non-invasive and open on all sides. You simply rest your chin calmly for about 10–15 seconds while the arm glides around you.",
      },
      {
        q: "Is radiation from dental CBCT safe?",
        a: "Modern dental CBCT uses a focused cone beam and ultra-low-dose pulsed exposure targeting only the jaw region — far lower than conventional medical CT scans.",
      },
      {
        q: "How quickly do I receive my CBCT scan report?",
        a: "Digital 3D images are reconstructed immediately during the same visit so the doctor can review findings with you and share copies if requested.",
      },
      {
        q: "Do I need more than one visit for a CBCT scan?",
        a: "No. Positioning, scanning, and initial digital viewing are completed within a single 10-minute appointment slot.",
      },
      {
        q: "Is the CBCT scan included or billable separately from treatment?",
        a: "CBCT imaging has a transparent standalone fee published in our tri-lingual rate card, and may be bundled into comprehensive implant plans with EMI options.",
      },
    ],
    relatedCareKey: null,
    bookingTreatmentValue: "3D CBCT Scan",
    rateKeyword: "cbct",
    fallbackFeeNote: "Transparent standalone diagnostic scan fee; same-visit walkthrough included.",
    diagramLabel:
      "Concentric CBCT imaging gantry rings projecting axial, coronal, and sagittal slice planes across a geometric jaw contour.",
    stageCaption: "360° Gantry Sweep • 3-Plane Volume • Same-Visit Review",
    schemaPreparation:
      "Remove eyeglasses and jewelry around the head and neck; no fasting or injections are required.",
    schemaFollowup:
      "Immediate chairside review of reconstructed 3D slices and guided treatment planning during the same visit.",
  },
] as const;

/** Quick lookup helper returning a treatment SEO entry by URL slug. */
export function getTreatmentBySlug(slug: string): TreatmentSeoEntry | undefined {
  return TREATMENTS_SEO.find((entry) => entry.slug === slug);
}

/** Map a hero `TreatmentId` to its corresponding `/treatments/[slug]` route. */
export function getTreatmentSlugById(id: TreatmentId): TreatmentSlug {
  const match = TREATMENTS_SEO.find((entry) => entry.treatmentId === id);
  return match?.slug ?? "dental-implants";
}

/**
 * Dynamically look up the live visible procedure in `clinicStore.procedures`
 * matching a treatment entry's `rateKeyword`. Falls back to the visible
 * consultation procedure when a specific procedure (such as Aligners) is not
 * yet listed in the clinic rate card.
 */
export function findProcedureForTreatment(
  procedures: readonly ClinicProcedure[],
  entry: TreatmentSeoEntry,
): TreatmentFeeMatch {
  const keyword = entry.rateKeyword.trim().toLowerCase();
  const visible = procedures.filter((proc) => proc.visible);

  if (keyword) {
    const direct = visible.find((proc) =>
      proc.title.en.trim().toLowerCase().includes(keyword),
    );
    if (direct) {
      return { procedure: direct, matchedDirectly: true };
    }
  }

  const consultationFallback = visible.find(
    (proc) =>
      proc.id === "consultation" ||
      proc.title.en.trim().toLowerCase().includes("consultation"),
  );
  if (consultationFallback) {
    return { procedure: consultationFallback, matchedDirectly: false };
  }

  return { procedure: null, matchedDirectly: false };
}
