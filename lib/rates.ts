/**
 * Shared constants, types, and tri-lingual copy for the Step 5
 * Maharashtra Clinical Transparency Rate Card & Reception QR Standee.
 */

/** Supported display languages for the rate schedule. */
export type RateLanguage = "en" | "mr" | "hi";

/** Filterable dental procedure categories. */
export type RateCategory = "all" | "diagnostics" | "restorative" | "implants";

/** Rate card & standee fee display modes powering DCI price-privacy. */
export type RateCardPriceMode = "exact" | "range" | "consultation";

/** Ordered rate card price display mode options for segmented controls. */
export const RATE_CARD_PRICE_MODES: readonly RateCardPriceMode[] = [
  "exact",
  "range",
  "consultation",
] as const;

/** Localized "on consultation" fee replacement copy per language. */
export const CONSULTATION_FEE_LABEL: Record<RateLanguage, string> = {
  en: "On Consultation",
  mr: "तपासणीनंतर",
  hi: "परामर्श के बाद",
};

/** Small mono labels above fee cells, localized per price display mode. */
export const PRICE_MODE_FEE_LABELS: Record<
  RateCardPriceMode,
  Record<RateLanguage, string>
> = {
  exact: { en: "From", mr: "सुरुवात", hi: "प्रारंभ" },
  range: { en: "Indicative Band", mr: "अंदाजित दर पट्टी", hi: "अनुमानित दर पट्टी" },
  consultation: { en: "Fee", mr: "शुल्क", hi: "शुल्क" },
};

/** Language selector button definition. */
export interface LanguageOption {
  /** Stable locale code. */
  code: RateLanguage;
  /** Native-script display label shown on the segmented pill toggle. */
  label: string;
  /** BCP 47 language tag for screen readers and script shaping. */
  htmlLang: string;
}

/** Localized strings shared across a single dental procedure row. */
export interface RateProcedure {
  /** Stable identifier used for React keys and row numbering. */
  id: string;
  /** Numeric procedure code displayed in mono tabular figures. */
  code: string;
  /** Procedure category for filter pills. */
  category: Exclude<RateCategory, "all">;
  /** Starting fee in Indian Rupees (whole integer). */
  startingFee: number;
  /** Display titles in English, Marathi, and Hindi. */
  title: Record<RateLanguage, string>;
  /** Short clinical note explaining what the starting fee covers. */
  note: Record<RateLanguage, string>;
}

/** Complete localized UI copy dictionary for the rate card section. */
export interface RateUiCopy {
  heading: string;
  headingAccent: string;
  subheading: string;
  categories: Record<RateCategory, string>;
  columns: {
    procedure: string;
    category: string;
    startingFee: string;
    action: string;
  };
  startingFrom: string;
  bookLabel: string;
  bookAriaPrefix: string;
  countLabel: (count: number) => string;
  previewStandee: string;
  doctorLabel: string;
  regLabel: string;
  complianceNote: string;
}

/** Regulatory identity and standee contact metadata. */
export const COMPLIANCE_META = {
  clinicName: "Aarogya Dental & Implant Studio — Dharampeth, Nagpur",
  clinicTitle: "Aarogya Dental & Implant Studio",
  clinicLocation: "Dharampeth, Nagpur",
  doctorName: "Dr. Rohan Deshmukh, MDS",
  registrationNumber: "A-18492-MH",
  phoneDisplay: "+91 95452 54085",
  phoneHref: "tel:+919545254085",
  standeeQrPayload: "https://wa.me/919545254085?text=Hello%20Aarogya%20Dental%2C%20please%20share%20the%20rate%20list",
  standeeEyebrow: "MAHARASHTRA CLINICAL TRANSPARENCY SCHEDULE",
  standeeScanLine:
    "Scan for English / मराठी / हिंदी Rate List & Instant WhatsApp Booking",
  standeeHours: "Mon – Sat  •  10:00 AM – 8:00 PM",
  standeeAddressLine: "West High Court Road, Dharampeth, Nagpur 440010",
  eyebrow: "MAHARASHTRA COMPLIANCE READY • TRI-LINGUAL SCHEDULE",
} as const;

/** Segmented 3-language toggle options in exact display order. */
export const LANGUAGE_OPTIONS: readonly LanguageOption[] = [
  { code: "en", label: "English", htmlLang: "en" },
  { code: "mr", label: "मराठी", htmlLang: "mr" },
  { code: "hi", label: "हिंदी", htmlLang: "hi" },
] as const;

/** Ordered category filter keys matching the UI pills. */
export const RATE_CATEGORIES: readonly RateCategory[] = [
  "all",
  "diagnostics",
  "restorative",
  "implants",
] as const;

/** Localized headings, labels, column names, and regulatory disclosures. */
export const RATE_COPY: Record<RateLanguage, RateUiCopy> = {
  en: {
    heading: "Transparent Treatment",
    headingAccent: "Rate Card.",
    subheading:
      "Standardized starting fees displayed in English, Marathi, and Hindi for clear decision-making before treatment begins.",
    categories: {
      all: "All",
      diagnostics: "Diagnostics",
      restorative: "Restorative",
      implants: "Implants",
    },
    columns: {
      procedure: "Procedure",
      category: "Category",
      startingFee: "Starting Fee",
      action: "Slot",
    },
    startingFrom: "From",
    bookLabel: "Book",
    bookAriaPrefix: "Book appointment for",
    countLabel: (count) =>
      `${count} ${count === 1 ? "Procedure" : "Procedures"}`,
    previewStandee: "Preview Reception QR Standee",
    doctorLabel: "Lead Clinician",
    regLabel: "Reg. No.",
    complianceNote:
      "Indicative starting fees published in accordance with Maharashtra Clinical Establishment transparency guidelines. Final written estimates are confirmed following clinical diagnosis.",
  },
  mr: {
    heading: "पारदर्शक उपचार",
    headingAccent: "दरपत्रक.",
    subheading:
      "उपचार सुरू करण्यापूर्वी स्पष्ट निर्णयासाठी इंग्रजी, मराठी आणि हिंदीमध्ये प्रमाणित प्रारंभिक शुल्क दर्शविलेले आहे.",
    categories: {
      all: "सर्व",
      diagnostics: "निदान",
      restorative: "पुनर्स्थापना",
      implants: "इम्प्लांट्स",
    },
    columns: {
      procedure: "उपचार प्रक्रिया",
      category: "प्रकार",
      startingFee: "प्रारंभिक दर",
      action: "नोंदणी",
    },
    startingFrom: "सुरुवात",
    bookLabel: "बुक करा",
    bookAriaPrefix: "या उपचारासाठी अपॉइंटमेंट बुक करा:",
    countLabel: (count) => `${count} उपचार`,
    previewStandee: "रिसेप्शन QR स्टँडी पहा",
    doctorLabel: "मुख्य दंततज्ञ",
    regLabel: "नोंदणी क्र.",
    complianceNote:
      "महाराष्ट्र क्लिनिकल एस्टॅब्लिशमेंट पारदर्शकता मार्गदर्शक तत्त्वांनुसार अंदाजित प्रारंभिक दर दर्शविलेले आहेत. प्रत्यक्ष तपासणीनंतर अंतिम लेखी उपचार अंदाज दिला जातो.",
  },
  hi: {
    heading: "पारदर्शी उपचार",
    headingAccent: "दर सूची.",
    subheading:
      "उपचार शुरू करने से पहले स्पष्ट जानकारी के लिए अंग्रेजी, मराठी और हिंदी में मानकीकृत प्रारंभिक शुल्क दर्शाए गए हैं।",
    categories: {
      all: "सभी",
      diagnostics: "निदान",
      restorative: "पुनर्स्थापना",
      implants: "इम्प्लांट्स",
    },
    columns: {
      procedure: "उपचार प्रक्रिया",
      category: "श्रेणी",
      startingFee: "प्रारंभिक शुल्क",
      action: "बुकिंग",
    },
    startingFrom: "प्रारंभ",
    bookLabel: "बुक करें",
    bookAriaPrefix: "इस उपचार के लिए अपॉइंटमेंट बुक करें:",
    countLabel: (count) => `${count} उपचार`,
    previewStandee: "रिसेप्शन QR स्टैंडी देखें",
    doctorLabel: "मुख्य दंत चिकित्सक",
    regLabel: "पंजीकरण सं.",
    complianceNote:
      "महाराष्ट्र क्लिनिकल एस्टैब्लिशमेंट पारदर्शिता दिशानिर्देशों के अनुसार अनुमानित प्रारंभिक दरें दर्शाई गई हैं। नैदानिक जांच के बाद अंतिम लिखित अनुमान प्रदान किया जाता है।",
  },
};

/** Eight authentic clinical procedures with accurate tri-lingual nomenclature. */
export const RATE_PROCEDURES: readonly RateProcedure[] = [
  {
    id: "consultation",
    code: "01",
    category: "diagnostics",
    startingFee: 500,
    title: {
      en: "Specialist Consultation",
      mr: "विशेषज्ञ तपासणी",
      hi: "विशेषज्ञ परामर्श",
    },
    note: {
      en: "Oral exam, chart review & treatment roadmap",
      mr: "संपूर्ण तोंडाची तपासणी व उपचार आराखडा",
      hi: "मौखिक जांच और उपचार योजना परामर्श",
    },
  },
  {
    id: "rvg-xray",
    code: "02",
    category: "diagnostics",
    startingFee: 350,
    title: {
      en: "Digital RVG X-Ray",
      mr: "डिजिटल एक्स-रे (RVG)",
      hi: "डिजिटल एक्स-रे (RVG)",
    },
    note: {
      en: "Ultra-low dose instant chairside radiograph",
      mr: "कमी रेडिएशन असलेला तत्काळ डिजिटल एक्स-रे",
      hi: "कम रेडिएशन वाला त्वरित डिजिटल एक्स-रे",
    },
  },
  {
    id: "scaling",
    code: "03",
    category: "restorative",
    startingFee: 1500,
    title: {
      en: "Ultrasonic Scaling & Polishing",
      mr: "दात स्वच्छता आणि पॉलिशिंग",
      hi: "दांतों की सफाई और पॉलिशिंग",
    },
    note: {
      en: "Full-mouth plaque removal & enamel polish",
      mr: "संपूर्ण दातांची स्वच्छता व पॉलिशिंग",
      hi: "पूर्ण मुख सफाई और इनेमल पॉलिशिंग",
    },
  },
  {
    id: "root-canal",
    code: "04",
    category: "restorative",
    startingFee: 4500,
    title: {
      en: "Painless Single-Sitting Root Canal",
      mr: "वेदनारहित रूट कॅनाल (RCT)",
      hi: "दर्दरहित रूट कैनाल (RCT)",
    },
    note: {
      en: "Rotary endodontics with apex locator precision",
      mr: "आधुनिक रोटरी तंत्राद्वारे सुरक्षित उपचार",
      hi: "रोटरी तकनीक से सटीक सिंगल-सिटिंग उपचार",
    },
  },
  {
    id: "composite-filling",
    code: "05",
    category: "restorative",
    startingFee: 1200,
    title: {
      en: "Tooth-Coloured Composite Filling",
      mr: "दातांच्या रंगाचे फिलिंग",
      hi: "दांत के रंग की फिलिंग",
    },
    note: {
      en: "Shade-matched nano-hybrid resin restoration",
      mr: "नैसर्गिक रंगाशी जुळणारे टिकाऊ फिलिंग",
      hi: "प्राकृतिक रंग से मेल खाने वाली टिकाऊ फिलिंग",
    },
  },
  {
    id: "zirconia-crown",
    code: "06",
    category: "implants",
    startingFee: 8500,
    title: {
      en: "Zirconia Metal-Free Crown",
      mr: "झिर्कोनिया कॅप (क्राउन)",
      hi: "ज़िरकोनिया कैप (क्राउन)",
    },
    note: {
      en: "CAD/CAM milled monolithic ceramic crown",
      mr: "मेटल-फ्री, मजबूत व नैसर्गिक दिसणारी कॅप",
      hi: "मेटल-फ्री, मजबूत और प्राकृतिक लुक वाली कैप",
    },
  },
  {
    id: "titanium-implant",
    code: "07",
    category: "implants",
    startingFee: 25000,
    title: {
      en: "Titanium Dental Implant",
      mr: "टायटॅनियम डेंटल इम्प्लांट",
      hi: "टाइटेनियम डेंटल इम्प्लांट",
    },
    note: {
      en: "Biocompatible fixture, guided surgical placement",
      mr: "जैवसुसंगत टायटॅनियम स्क्रू व अचूक बसवणी",
      hi: "बायोकम्पैटिबल फिक्सचर और सटीक प्लेसमेंट",
    },
  },
  {
    id: "cbct-scan",
    code: "08",
    category: "diagnostics",
    startingFee: 2200,
    title: {
      en: "Digital 3D CBCT Jaw Scan",
      mr: "डिजिटल 3D CBCT स्कॅन",
      hi: "डिजिटल 3D CBCT स्कैन",
    },
    note: {
      en: "3D bone density mapping for implants & nerves",
      mr: "हाडांची घनता व नसांचे 3D डिजिटल मॅपिंग",
      hi: "इम्प्लांट और नसों हेतु 3D बोन मैपिंग",
    },
  },
] as const;

/** Format an integer INR fee with Indian digit grouping and rupee prefix. */
export function formatFeeINR(amount: number): string {
  return `\u20B9${Math.round(amount).toLocaleString("en-IN")}`;
}

/**
 * Format an approximate indicative fee band (e.g. "₹4,000 – ₹5,000") for the
 * rate card "range" price display mode. Rounding: 500 under ₹5,000, 1,000 at
 * ₹5,000–₹24,999, 5,000 at ₹25,000 and above; the band top is the next
 * rounding step (or +1,000 for large fees that round exactly to the step).
 */
export function formatFeeRangeINR(startingFee: number): string {
  const fee = Math.max(0, Math.round(startingFee));

  let step: number;
  if (fee < 5000) {
    step = 500;
  } else if (fee < 25000) {
    step = 1000;
  } else {
    step = 5000;
  }

  const lower = Math.round(fee / step) * step;
  const upper =
    lower >= fee ? Math.max(fee, lower + 1000) : Math.ceil(fee / step) * step;

  return `${formatFeeINR(lower)} – ${formatFeeINR(upper)}`;
}
