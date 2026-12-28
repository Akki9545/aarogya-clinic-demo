/**
 * Tri-lingual (English / Marathi / Hindi) post-operative care content and the
 * zero-API WhatsApp message toolkit for the `/care` guide page and the
 * "WhatsApp Quick Send" console inside `/admin`.
 *
 * All outbound template copy is strictly emoji-free, warm, and uses a
 * professional Indian clinical tone. Every helper here is pure and
 * dependency-free except `@/lib/security` and `@/lib/rates`, so it can be
 * imported from the store, the composer, and static build steps without
 * circular imports.
 */

import type { RateLanguage } from "@/lib/rates";
import {
  MAX_WHATSAPP_MESSAGE_LENGTH,
  isSafeHttpUrl,
  sanitizeStoredText,
  stripControlChars,
} from "@/lib/security";

/** Display language codes supported across the care system. */
export type CareLanguage = RateLanguage;

/** Stable procedure keys for the four high-frequency post-op guides. */
export type CareProcedureKey = "extraction" | "rct" | "implant" | "scaling";

/** Ordered procedure keys used for pill tabs and admin dropdowns. */
export const CARE_PROCEDURES: readonly CareProcedureKey[] = [
  "extraction",
  "rct",
  "implant",
  "scaling",
];

/** Ordered language codes used for segmented EN / MR / HI controls. */
export const CARE_LANGUAGES: readonly CareLanguage[] = ["en", "mr", "hi"];

/** One localized post-op care guide block for a single procedure. */
export interface LocalizedCareGuide {
  /** Localized procedure display titles (e.g. "Tooth Extraction"). */
  title: Record<CareLanguage, string>;
  /** Localized short recovery-window summary line. */
  recoveryWindow: Record<CareLanguage, string>;
  /** 4–5 practical "do this" recovery steps. */
  dos: Record<CareLanguage, string[]>;
  /** 4–5 practical "avoid this" recovery steps. */
  donts: Record<CareLanguage, string[]>;
  /** Clinical red-flag signs that warrant an immediate clinic call. */
  urgentSigns: Record<CareLanguage, string[]>;
}

/** The four high-frequency procedures with full tri-lingual clinical copy. */
export const POST_OP_GUIDES: Record<CareProcedureKey, LocalizedCareGuide> = {
  extraction: {
    title: {
      en: "Tooth Extraction",
      mr: "दात काढणे",
      hi: "दांत निकलवाना",
    },
    recoveryWindow: {
      en: "Most healing settles within 3–5 days.",
      mr: "साधारणपणे जखम 3–5 दिवसांत बरी होते.",
      hi: "आमतौर पर घाव 3–5 दिनों में शांत हो जाता है।",
    },
    dos: {
      en: [
        "Bite firmly on the sterile gauze for 30–45 minutes after the visit.",
        "Take your prescribed medicines on time, after light food.",
        "Hold a cold compress against the cheek for 10–15 minutes during the first 24 hours.",
        "Eat soft, lukewarm food for the first two days.",
        "Keep your head slightly raised while resting.",
      ],
      mr: [
        "उपचारानंतर निर्जंतुक गॉज पट्टीवर 30–45 मिनिटे घट्ट दाबून धरा.",
        "डॉक्टरांनी दिलेली औषधे वेळेत आणि हलक्या जेवणानंतर घ्या.",
        "पहिल्या 24 तासांत बाहेरून गालावर 10–15 मिनिटे बर्फाचा थंड शेक द्या.",
        "पहिल्या दोन दिवसांत मऊ आणि कोमट अन्न खा.",
        "विश्रांती घेताना डोके थोडे उंचावर ठेवा.",
      ],
      hi: [
        "उपचार के बाद साफ गॉज पट्टी को 30–45 मिनट तक दृढ़ता से दबाकर रखें।",
        "डॉक्टर द्वारा दी गई दवाएं समय पर और हल्के भोजन के बाद लें।",
        "पहले 24 घंटों में गाल के बाहर से 10–15 मिनट तक बर्फ से ठंडी सिंकाई करें।",
        "पहले दो दिनों तक नरम और गुनगुना भोजन लें।",
        "आराम करते समय सिर थोड़ा ऊंचा रखें।",
      ],
    },
    donts: {
      en: [
        "Do not rinse vigorously or spit for the first 24 hours.",
        "Avoid smoking, chewing tobacco, and alcohol for at least 72 hours.",
        "Do not use a straw for the first week.",
        "Skip hot, spicy, and crunchy food for three days.",
        "Do not brush the extraction site aggressively.",
      ],
      mr: [
        "पहिल्या 24 तासांत जोरात गुळण्या करू नका किंवा थुंकू नका.",
        "किमान 72 तास धूम्रपान, तंबाखू/गुटखा आणि मद्यपान पूर्ण टाळा.",
        "पहिल्या आठवड्यात स्ट्रॉ वापरू नका.",
        "तीन दिवस अति गरम, तिखट आणि कडक पदार्थ खाऊ नका.",
        "दात काढलेल्या जागेवर जोरात ब्रश करू नका.",
      ],
      hi: [
        "पहले 24 घंटों तक जोर से कुल्ला न करें और बार-बार न थूकें।",
        "कम से कम 72 घंटे तक धूम्रपान, तंबाकू/गुटखा और शराब से पूरी तरह बचें।",
        "पहले सप्ताह में स्ट्रॉ का उपयोग न करें।",
        "तीन दिनों तक बहुत गर्म, तीखा और कठोर भोजन न खाएं।",
        "दांत निकालने वाली जगह पर जोर से ब्रश न करें।",
      ],
    },
    urgentSigns: {
      en: [
        "Heavy bleeding that continues beyond 4–6 hours.",
        "Severe swelling spreading toward the eye or neck.",
        "Fever above 38°C (100.4°F) with throbbing pain.",
        "Trouble breathing or swallowing.",
        "A bad taste or pus that persists beyond two days.",
      ],
      mr: [
        "4–6 तासांनंतरही सुरू राहणारा जास्त रक्तस्राव.",
        "डोळ्याकडे किंवा मानेकडे पसरणारी तीव्र सूज.",
        "ठणकणाऱ्या वेदनेसोबत 38°C (100.4°F) पेक्षा जास्त ताप.",
        "श्वास घेण्यास किंवा गिळण्यास त्रास होणे.",
        "दोन दिवसांनंतरही तोंडात खराब चव राहणे किंवा पू येणे.",
      ],
      hi: [
        "4–6 घंटों के बाद भी लगातार तेज रक्तस्राव होना।",
        "आंख या गर्दन की ओर बढ़ती हुई गंभीर सूजन।",
        "तेज धड़कते दर्द के साथ 38°C (100.4°F) से अधिक बुखार।",
        "सांस लेने या निगलने में परेशानी होना।",
        "दो दिनों के बाद भी खराब स्वाद रहना या मवाद आना।",
      ],
    },
  },
  rct: {
    title: {
      en: "Root Canal",
      mr: "रूट कॅनाल",
      hi: "रूट कैनाल",
    },
    recoveryWindow: {
      en: "Pain usually settles within 48 hours; sensitivity fades over a few days.",
      mr: "वेदना साधारणपणे 48 तासांत कमी होतात; संवेदनशीलता काही दिवसांत जाते.",
      hi: "दर्द आमतौर पर 48 घंटों में शांत होता है; संवेदनशीलता कुछ दिनों में कम हो जाती है।",
    },
    dos: {
      en: [
        "Take your prescribed painkillers and antibiotics on time.",
        "Rinse gently with warm salt water from the next day.",
        "Chew on the opposite side until the numbness is completely gone.",
        "Prefer soft food; avoid very hot or iced items for a few days.",
        "Keep all follow-up visits to complete the treatment.",
      ],
      mr: [
        "दिलेली वेदनाशामक आणि अँटिबायोटिक औषधे वेळेत घ्या.",
        "पुढील दिवसापासून कोमट मिठाच्या पाण्याने हळूच गुळणा करा.",
        "बधिरपणा पूर्ण जाईपर्यंत दुसऱ्या बाजूने चावा.",
        "काही दिवस मऊ अन्न घ्या; अति गरम किंवा थंड पदार्थ टाळा.",
        "उपचार पूर्ण करण्यासाठी सर्व फॉलो-अप भेटी नक्की घ्या.",
      ],
      hi: [
        "निर्धारित दर्द निवारक और एंटीबायोटिक दवाएं समय पर लें।",
        "अगले दिन से गुनगुने नमक के पानी से हल्का कुल्ला करें।",
        "सुन्नपन पूरी तरह खत्म होने तक दूसरी तरफ से चबाएं।",
        "कुछ दिनों तक नरम भोजन लें; बहुत गर्म या ठंडी चीजों से बचें।",
        "उपचार पूरा करने के लिए सभी फॉलो-अप विजिट समय पर करें।",
      ],
    },
    donts: {
      en: [
        "Do not bite hard or sticky food on the treated tooth until it gets its final crown.",
        "Avoid alcohol and heavy chewing on that side for a week.",
        "Do not postpone your follow-up appointments.",
        "Skip tobacco completely while the area is healing.",
      ],
      mr: [
        "अंतिम कॅप (क्राउन) बसवेपर्यंत उपचारित दातावर कडक किंवा चिकट पदार्थ चावू नका.",
        "एका आठवड्यासाठी त्या बाजूने जोरात चावणे आणि मद्यपान टाळा.",
        "फॉलो-अप भेटी पुढे ढकलू नका.",
        "जखम बरी होईपर्यंत तंबाखू पूर्णपणे टाळा.",
      ],
      hi: [
        "अंतिम कैप (क्राउन) लगने तक इलाज किए गए दांत पर कठोर या चिपचिपा भोजन न चबाएं।",
        "एक सप्ताह तक उस तरफ भारी चबाने और शराब से बचें।",
        "अपनी फॉलो-अप अपॉइंटमेंट को न टालें।",
        "इलाज के दौरान तंबाकू से पूरी तरह परहेज रखें।",
      ],
    },
    urgentSigns: {
      en: [
        "Pain that persists or worsens 48 hours after the procedure.",
        "Swelling that spreads to the cheek or jawline.",
        "A bad taste or pus that does not settle.",
        "Trouble opening the mouth beyond 24 hours.",
      ],
      mr: [
        "उपचारानंतर 48 तासांनीही वेदना सुरू राहणे किंवा वाढणे.",
        "गाल किंवा जबड्याकडे पसरणारी सूज.",
        "कमी न होणारी खराब चव किंवा पू येणे.",
        "24 तासांनंतरही तोंड उघडण्यास त्रास होणे.",
      ],
      hi: [
        "प्रक्रिया के 48 घंटे बाद भी दर्द बना रहना या बढ़ना।",
        "गाल या जबड़े तक फैलती हुई सूजन।",
        "खराब स्वाद या मवाद जो कम न हो रहा हो।",
        "24 घंटे बाद भी मुंह खोलने में कठिनाई होना।",
      ],
    },
  },
  implant: {
    title: {
      en: "Dental Implant",
      mr: "डेंटल इम्प्लांट",
      hi: "डेंटल इम्प्लांट",
    },
    recoveryWindow: {
      en: "Surgical settling takes 48–72 hours; full integration takes a few months.",
      mr: "शस्त्रक्रियेनंतर आराम मिळण्यास 48–72 तास लागतात; पूर्ण मजबुतीस काही महिने लागतात.",
      hi: "सर्जरी के बाद शुरुआती आराम 48–72 घंटों में आता है; पूर्ण जुड़ाव में कुछ महीने लगते हैं।",
    },
    dos: {
      en: [
        "Gently rinse with warm salt water from day two.",
        "Take all prescribed antibiotics and painkillers exactly as directed.",
        "Keep your head elevated and rest for the first 48 hours.",
        "Eat soft, room-temperature food for the first week.",
        "Keep your suture-removal follow-up visit.",
      ],
      mr: [
        "दुसऱ्या दिवसापासून कोमट मिठाच्या पाण्याने हळूच गुळणा करा.",
        "सर्व अँटिबायोटिक आणि वेदनाशामक औषधे डॉक्टरांच्या सूचनेनुसार घ्या.",
        "पहिल्या 48 तासांत डोके उंचावर ठेवून पुरेशी विश्रांती घ्या.",
        "पहिल्या आठवड्यात मऊ आणि सामान्य तापमानाचे अन्न घ्या.",
        "टाके काढण्यासाठी दिलेली फॉलो-अप भेट नक्की घ्या.",
      ],
      hi: [
        "दूसरे दिन से गुनगुने नमक के पानी से हल्के से कुल्ला करें।",
        "सभी निर्धारित एंटीबायोटिक और दर्द निवारक दवाएं डॉक्टर के निर्देशानुसार लें।",
        "पहले 48 घंटे सिर ऊंचा रखकर आराम करें।",
        "पहले सप्ताह में नरम और सामान्य तापमान का भोजन लें।",
        "टांके हटाने के लिए फॉलो-अप विजिट समय पर जरूर कराएं।",
      ],
    },
    donts: {
      en: [
        "Do not rinse hard, spit, smoke, or use a straw for 48–72 hours.",
        "Avoid sun exposure, heavy exercise, and bending for a week.",
        "Do not touch or press the implant site.",
        "Skip sticky or crunchy food near the implant for two weeks.",
      ],
      mr: [
        "48–72 तास जोरात गुळण्या, थुंकणे, धूम्रपान किंवा स्ट्रॉचा वापर करू नका.",
        "एका आठवड्यासाठी प्रखर ऊन, जड व्यायाम आणि वाकणे टाळा.",
        "इम्प्लांटच्या जागेला हात लावू नका किंवा दाब देऊ नका.",
        "दोन आठवडे इम्प्लांटजवळ चिकट किंवा कडक पदार्थ खाऊ नका.",
      ],
      hi: [
        "48–72 घंटे तक जोर से कुल्ला, थूकना, धूम्रपान या स्ट्रॉ का उपयोग न करें।",
        "एक सप्ताह तक तेज धूप, भारी व्यायाम और झुकने से बचें।",
        "इम्प्लांट वाली जगह को छूएं या दबाएं नहीं।",
        "दो सप्ताह तक इम्प्लांट के पास चिपचिपा या कठोर भोजन न खाएं।",
      ],
    },
    urgentSigns: {
      en: [
        "Swelling or redness that worsens after day three.",
        "Fever, chills, or pus discharge from the site.",
        "Loosening or visible movement of the implant post.",
        "Persistent numbness of the lip or chin beyond 48 hours.",
      ],
      mr: [
        "तिसऱ्या दिवसानंतर वाढणारी सूज किंवा लालसरपणा.",
        "ताप, थंडी वाजणे किंवा त्या जागेतून पू येणे.",
        "इम्प्लांट सैल होणे किंवा हलताना जाणवणे.",
        "48 तासांनंतरही ओठ किंवा हनुवटीमध्ये बधिरपणा राहणे.",
      ],
      hi: [
        "तीसरे दिन के बाद बढ़ती हुई सूजन या लालिमा।",
        "बुखार, ठंड लगना या उस स्थान से मवाद आना।",
        "इम्प्लांट पोस्ट का ढीला पड़ना या हिलना।",
        "48 घंटे के बाद भी होंठ या ठोड़ी में सुन्नपन बना रहना।",
      ],
    },
  },
  scaling: {
    title: {
      en: "Scaling & Polishing",
      mr: "स्केलिंग व पॉलिशिंग",
      hi: "स्केलिंग व पॉलिशिंग",
    },
    recoveryWindow: {
      en: "Sensitivity usually settles within 1–2 days.",
      mr: "संवेदनशीलता साधारणपणे 1–2 दिवसांत कमी होते.",
      hi: "संवेदनशीलता आमतौर पर 1–2 दिनों में शांत हो जाती है।",
    },
    dos: {
      en: [
        "Rinse gently with warm water; mild gum bleeding is normal for a day or two.",
        "Brush twice daily with a soft-bristled brush and use dental floss daily.",
        "Use an antiseptic mouthwash as prescribed.",
        "Avoid very hot or cold food for one to two days.",
        "Book your next scaling after six months.",
      ],
      mr: [
        "कोमट पाण्याने हळूच गुळणा करा; 1–2 दिवस हिरड्यांतून थोडा रक्तस्राव सामान्य आहे.",
        "मऊ ब्रशने दिवसातून दोनदा ब्रश करा आणि दररोज डेंटल फ्लॉस वापरा.",
        "डॉक्टरांच्या सूचनेनुसार अँटिसेप्टिक माउथवॉश वापरा.",
        "1–2 दिवस अति गरम किंवा थंड पदार्थ टाळा.",
        "पुढच्या 6 महिन्यांनी नियमित स्केलिंगची वेळ नोंदवा.",
      ],
      hi: [
        "गुनगुने पानी से हल्का कुल्ला करें; 1–2 दिन मसूड़ों से हल्का खून आना सामान्य है।",
        "मुलायम ब्रश से दिन में दो बार ब्रश करें और रोज डेंटल फ्लॉस का उपयोग करें।",
        "डॉक्टर के बताए अनुसार एंटीसेप्टिक माउथवॉश का उपयोग करें।",
        "1–2 दिन बहुत गर्म या ठंडी चीजों से बचें।",
        "अगली स्केलिंग के लिए 6 महीने बाद का अपॉइंटमेंट बुक करें।",
      ],
    },
    donts: {
      en: [
        "Do not skip brushing even if the gums feel tender.",
        "Avoid tea, coffee, and strongly coloured food for 24 hours to prevent staining.",
        "Avoid tobacco and chewing tobacco completely.",
        "Do not postpone your six-month recall visit.",
      ],
      mr: [
        "हिरड्या संवेदनशील वाटल्या तरी ब्रश करणे थांबवू नका.",
        "डाग टाळण्यासाठी 24 तास चहा, कॉफी आणि गडद रंगाचे पदार्थ टाळा.",
        "तंबाखू आणि गुटख्याचे सेवन पूर्णपणे टाळा.",
        "6 महिन्यांची नियमित तपासणी पुढे ढकलू नका.",
      ],
      hi: [
        "मसूड़े संवेदनशील लगें तब भी ब्रश करना बंद न करें।",
        "दाग से बचने के लिए 24 घंटे तक चाय, कॉफी और गहरे रंग के भोजन से बचें।",
        "तंबाकू और गुटखे से पूरी तरह परहेज करें।",
        "अपनी 6 महीने की नियमित जांच को न टालें।",
      ],
    },
    urgentSigns: {
      en: [
        "Bleeding that continues beyond two days.",
        "Fever or pus forming at the gum line.",
        "A loose or shifting tooth.",
        "Persistent swelling of the gums or jaw.",
      ],
      mr: [
        "दोन दिवसांनंतरही सुरू राहणारा रक्तस्राव.",
        "ताप येणे किंवा हिरड्यांच्या कडेला पू होणे.",
        "एखादा दात सैल होणे किंवा हलणे.",
        "हिरड्या किंवा जबड्यावर सतत सूज राहणे.",
      ],
      hi: [
        "दो दिनों के बाद भी लगातार रक्तस्राव जारी रहना।",
        "बुखार या मसूड़ों की रेखा पर मवाद बनना।",
        "किसी दांत का ढीला होना या हिलना।",
        "मसूड़ों या जबड़े में लगातार सूजन रहना।",
      ],
    },
  },
};

/** Localized card headings shared by every procedure on the care page. */
export const CARE_CARD_HEADINGS: Record<
  "dos" | "donts" | "urgent",
  Record<CareLanguage, string>
> = {
  dos: {
    en: "Do's",
    mr: "काय करावे",
    hi: "क्या करें",
  },
  donts: {
    en: "Don'ts",
    mr: "काय करू नये",
    hi: "क्या न करें",
  },
  urgent: {
    en: "When to Call Immediately",
    mr: "तातडीने कधी कॉल करावा",
    hi: "कब तुरंत कॉल करें",
  },
};

/** Localized supporting copy for the care page chrome and clinic strip. */
export const CARE_UI_COPY: Record<
  | "urgentNote"
  | "yourClinic"
  | "doctor"
  | "timings"
  | "phone",
  Record<CareLanguage, string>
> = {
  urgentNote: {
    en: "Call the clinic right away if you notice any of these signs.",
    mr: "यापैकी कोणतेही लक्षण दिसल्यास ताबडतोब क्लिनिकला कॉल करा.",
    hi: "इनमें से कोई भी लक्षण दिखे तो तुरंत क्लिनिक को कॉल करें।",
  },
  yourClinic: {
    en: "Your Clinic",
    mr: "तुमचे क्लिनिक",
    hi: "आपका क्लिनिक",
  },
  doctor: {
    en: "Doctor",
    mr: "डॉक्टर",
    hi: "डॉक्टर",
  },
  timings: {
    en: "Timings",
    mr: "वेळा",
    hi: "समय",
  },
  phone: {
    en: "Phone",
    mr: "फोन",
    hi: "फोन",
  },
};

/** Runtime guard: one of the four supported care procedure keys. */
export function isValidCareProcedureKey(
  value: unknown,
): value is CareProcedureKey {
  return (
    typeof value === "string" &&
    (CARE_PROCEDURES as readonly string[]).includes(value)
  );
}

/** Runtime guard: one of the three supported care display languages. */
export function isValidCareLanguage(value: unknown): value is CareLanguage {
  return (
    typeof value === "string" && (CARE_LANGUAGES as readonly string[]).includes(value)
  );
}

/** Runtime guard: a clean 10-digit Indian mobile starting with 6–9. */
export function isValidIndianPhone10(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length === 10 &&
    /^[6-9]\d{9}$/.test(value)
  );
}

/**
 * Strip spaces, dashes, parentheses, plus signs, and any other separators from
 * a raw phone input, drop a leading trunk `0` or a `+91` / `91` country prefix,
 * and return the clean 10-digit Indian mobile (must start with 6–9).
 * Returns `null` when the input cannot become a valid Indian mobile.
 */
export function sanitizeIndianPhone(input: string): string | null {
  if (typeof input !== "string") return null;
  let digits = stripControlChars(input).replace(/\D/g, "");

  // Country-code form: 91XXXXXXXXXX (12 digits).
  if (digits.length === 12 && digits.startsWith("91")) {
    digits = digits.slice(2);
  }
  // Local trunk form: 0XXXXXXXXXX (11 digits).
  if (digits.length === 11 && digits.startsWith("0")) {
    digits = digits.slice(1);
  }

  return isValidIndianPhone10(digits) ? digits : null;
}

/** Format a clean 10-digit Indian mobile as the display `+91 XXXXX XXXXX`. */
export function formatIndianPhone10(phone10: string): string {
  if (!isValidIndianPhone10(phone10)) return phone10;
  return `+91 ${phone10.slice(0, 5)} ${phone10.slice(5)}`;
}

/**
 * Strip ASCII control characters while preserving newline formatting (`\n`)
 * for multi-line WhatsApp message bodies.
 */
function sanitizeMultilineMessage(value: string, maxLength: number): string {
  const normalized = value.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  let out = "";
  for (let i = 0; i < normalized.length; i++) {
    const code = normalized.charCodeAt(i);
    if (code === 0x0a || (code > 0x1f && code !== 0x7f)) {
      out += normalized[i];
    }
  }
  const trimmed = out.trim();
  return trimmed.length > maxLength ? trimmed.slice(0, maxLength) : trimmed;
}

/**
 * Build the canonical zero-API WhatsApp deep link for a patient number.
 * `phone10` must be a clean 10-digit Indian mobile (from
 * `sanitizeIndianPhone`); returns `""` if invalid. Preserves line breaks so
 * multi-line clinic templates render cleanly inside WhatsApp.
 */
export function buildWhatsAppUrl(phone10: string, message: string): string {
  const validPhone = sanitizeIndianPhone(phone10);
  if (!validPhone) return "";
  const cleanMessage = sanitizeMultilineMessage(
    message,
    MAX_WHATSAPP_MESSAGE_LENGTH,
  );
  return `https://wa.me/91${validPhone}?text=${encodeURIComponent(cleanMessage)}`;
}

/** Stable identifiers for the four zero-API WhatsApp message templates. */
export type CareTemplateId = "post_op" | "recall_6m" | "followup" | "review";

/**
 * One-tap prefill handed from the Appointments Manager into the WhatsApp
 * Quick Send composer: patient identity plus the matching template and
 * optional procedure, so receptionists can act in a single tap.
 */
export interface QuickSendPrefill {
  /** Patient full name to pre-fill in the composer. */
  patientName: string;
  /** Raw patient phone input (cleaned on demand by `sanitizeIndianPhone`). */
  phone: string;
  /** Template to pre-select in the composer. */
  template: CareTemplateId;
  /** Procedure to pre-select when the template is the post-op care guide. */
  procedure?: CareProcedureKey;
}

/** Runtime guard: one of the four supported quick-send templates. */
export function isValidCareTemplate(value: unknown): value is CareTemplateId {
  return (
    value === "post_op" ||
    value === "recall_6m" ||
    value === "followup" ||
    value === "review"
  );
}

/** Metadata for one quick-send template option in the admin composer. */
export interface CareTemplateMeta {
  /** Stable template identifier. */
  id: CareTemplateId;
  /** Composer label shown on the template selector. */
  label: string;
  /** Short one-line description of when to use the template. */
  description: string;
}

/** Ordered template options for the "WhatsApp Quick Send" composer. */
export const CARE_TEMPLATES: readonly CareTemplateMeta[] = [
  {
    id: "post_op",
    label: "Post-Op Care Guide",
    description: "Recovery steps plus the tri-lingual care page link.",
  },
  {
    id: "recall_6m",
    label: "6-Month Recall",
    description: "Check-up and scaling recall with a booking link.",
  },
  {
    id: "followup",
    label: "Crown / Aligner Follow-Up",
    description: "Fitting and treatment follow-up reminder.",
  },
  {
    id: "review",
    label: "Feedback / Review Shield",
    description: "Private post-visit experience request to /review.",
  },
] as const;

/** Plain label lookup per template id, for the quick-send log. */
export const TEMPLATE_LABELS: Record<CareTemplateId, string> = {
  post_op: "Post-Op Care Guide",
  recall_6m: "6-Month Recall",
  followup: "Crown / Aligner Follow-Up",
  review: "Feedback / Review Shield",
};

/** All inputs used by the zero-API WhatsApp message generator. */
export interface ClinicMessageParams {
  /** Patient full name as saved on the appointment. */
  patientName: string;
  /** Template language for all interpolated copy. */
  language: CareLanguage;
  /** Which of the four templates to render. */
  template: CareTemplateId;
  /** Procedure used by the post-op template (ignored by the others). */
  procedure: CareProcedureKey;
  /** Origin URL (e.g. `https://clinic.example`); empty renders relative links. */
  origin: string;
  /** Live clinic full name from the shared store profile. */
  clinicName: string;
  /** Live doctor display name from the shared store profile. */
  doctorName: string;
  /** Live clinic timings line from the shared store profile. */
  timings: string;
  /** Live clinic display phone from the shared store profile. */
  clinicPhone: string;
}

/** Resolve a user-supplied origin to a safe http(s) origin, or `""`. */
function resolveSafeOrigin(raw: string): string {
  if (!raw || !isSafeHttpUrl(raw)) return "";
  try {
    return new URL(raw).origin;
  } catch {
    return "";
  }
}

/**
 * Generate a warm, professional, zero-emoji clinic WhatsApp message in the
 * selected language. Every interpolated field is sanitized, and all links are
 * built from a validated origin so the output is always safe to open.
 */
export function generateClinicWhatsAppMessage(
  params: ClinicMessageParams,
): string {
  const name = sanitizeStoredText(params.patientName, 100) || "there";
  const clinic =
    sanitizeStoredText(params.clinicName, 100) || "Aarogya Dental & Implant Studio";
  const doctor = sanitizeStoredText(params.doctorName, 80) || "the care team";
  const timings = sanitizeStoredText(params.timings, 120);
  const phone = sanitizeStoredText(params.clinicPhone, 24);
  const lang = isValidCareLanguage(params.language) ? params.language : "en";
  const procedure = isValidCareProcedureKey(params.procedure)
    ? params.procedure
    : "rct";
  const origin = resolveSafeOrigin(params.origin);
  const guide = POST_OP_GUIDES[procedure];
  const bookLink = origin ? `${origin}/#book` : "/#book";
  const reviewLink = origin ? `${origin}/review` : "/review";
  const careLink = `${origin}/care?procedure=${procedure}&lang=${lang}`;

  let lines: string[];

  switch (params.template) {
    case "post_op": {
      lines = [
        lang === "en" ? `Hello ${name},` : `नमस्कार ${name},`,
        "",
        lang === "en"
          ? `A post-op care reminder from ${clinic} (${doctor}) for your ${guide.title.en}.`
          : lang === "mr"
            ? `${clinic} (${doctor}) कडून तुमच्या ${guide.title.mr} उपचारानंतरच्या काळजीसाठी हा संदेश.`
            : `${clinic} (${doctor}) की ओर से आपके ${guide.title.hi} के बाद की देखभाल के लिए यह संदेश।`,
        "",
        guide.recoveryWindow[lang],
        "",
        lang === "en"
          ? `Your full step-by-step care guide:\n${careLink}`
          : lang === "mr"
            ? `तुमचे संपूर्ण टप्प्याटप्प्याचे मार्गदर्शन:\n${careLink}`
            : `आपकी पूरी चरणबद्ध देखभाल मार्गदर्शिका:\n${careLink}`,
        "",
        lang === "en"
          ? `If you notice severe swelling, bleeding that does not stop, fever, or difficulty breathing, please call us right away at ${phone}.`
          : lang === "mr"
            ? `तीव्र सूज, न थांबणारा रक्तस्राव, ताप किंवा श्वास घेण्यास त्रास जाणवल्यास, कृपया ताबडतोब ${phone} वर संपर्क साधा.`
            : `यदि तेज सूजन, न रुकने वाला रक्तस्राव, बुखार या सांस लेने में परेशानी हो, तो कृपया तुरंत ${phone} पर संपर्क करें।`,
        "",
        lang === "en"
          ? "Wishing you a quick and comfortable recovery."
          : lang === "mr"
            ? "तुम्हाला लवकरात लवकर आणि आरामदायी बरे वाटू दे, ही शुभेच्छा."
            : "आपके शीघ्र और आरामदायक स्वास्थ्य लाभ की कामना।",
        `- ${clinic}`,
      ];
      break;
    }

    case "recall_6m": {
      lines = [
        lang === "en" ? `Hello ${name},` : `नमस्कार ${name},`,
        "",
        lang === "en"
          ? "It has been about 6 months since your last dental visit. A routine check-up and scaling keep gums healthy and catch problems early."
          : lang === "mr"
            ? "तुमच्या शेवटच्या दंत तपासणीला सुमारे 6 महिने झाले आहेत. नियमित तपासणी व स्केलिंगमुळे हिरड्या निरोगी राहतात आणि समस्या वेळेत लक्षात येतात."
            : "आपकी पिछली दंत जांच को लगभग 6 महीने हो चुके हैं। नियमित जांच और स्केलिंग से मसूड़े स्वस्थ रहते हैं और समस्याएं समय रहते पकड़ में आती हैं।",
        "",
        lang === "en"
          ? `Book or reschedule your visit:\n${bookLink}\nTimings: ${timings}`
          : lang === "mr"
            ? `तुमची भेट बुक करा किंवा वेळ बदला:\n${bookLink}\nवेळा: ${timings}`
            : `अपनी जांच बुक करें या समय बदलें:\n${bookLink}\nसमय: ${timings}`,
        "",
        `- ${clinic}, ${doctor}`,
      ];
      break;
    }

    case "followup": {
      lines = [
        lang === "en" ? `Hello ${name},` : `नमस्कार ${name},`,
        "",
        lang === "en"
          ? `A gentle reminder from ${clinic} for your crown fitting / aligner / treatment follow-up with ${doctor}.`
          : lang === "mr"
            ? `${clinic} कडून ${doctor} यांच्यासोबतच्या तुमच्या क्राउन फिटिंग / अलाइनर / उपचार फॉलो-अपची ही नम्र आठवण.`
            : `${clinic} की ओर से ${doctor} के साथ आपके क्राउन फिटिंग / अलाइनर / उपचार फॉलो-अप का यह विनम्र अनुस्मारक।`,
        "",
        lang === "en"
          ? `Timings: ${timings}\nBook or reschedule: ${bookLink}`
          : lang === "mr"
            ? `वेळा: ${timings}\nबुक करा किंवा वेळ बदला: ${bookLink}`
            : `समय: ${timings}\nबुक करें या समय बदलें: ${bookLink}`,
        "",
        lang === "en"
          ? "We look forward to seeing you."
          : lang === "mr"
            ? "आम्ही तुमच्या भेटीची वाट पाहत आहोत."
            : "हमें आपकी प्रतीक्षा रहेगी।",
        `- ${clinic}`,
      ];
      break;
    }

    case "review":
    default: {
      lines = [
        lang === "en" ? `Hello ${name},` : `नमस्कार ${name},`,
        "",
        lang === "en"
          ? `Thank you for visiting ${clinic}. Your feedback helps us keep our care better.`
          : lang === "mr"
            ? `${clinic} ला भेट दिल्याबद्दल मनःपूर्वक धन्यवाद. तुमचा अभिप्राय आमची सेवा अधिक चांगली ठेवण्यास मदत करतो.`
            : `${clinic} आने के लिए आपका हार्दिक धन्यवाद। आपकी प्रतिक्रिया हमें अपनी देखभाल और बेहतर बनाने में मदद करती है।`,
        "",
        lang === "en"
          ? `Please share your experience with us (private and secure):\n${reviewLink}`
          : lang === "mr"
            ? `कृपया तुमचा अनुभव आमच्याशी शेअर करा (खाजगी व सुरक्षित):\n${reviewLink}`
            : `कृपया अपना अनुभव हमारे साथ साझा करें (निजी और सुरक्षित):\n${reviewLink}`,
        "",
        `- ${clinic}`,
      ];
      break;
    }
  }

  return lines.join("\n");
}

/** Keyword mapping from an appointment treatment label to a care key. */
const TREATMENT_KEYWORDS: ReadonlyArray<
  [CareProcedureKey, RegExp]
> = [
  ["rct", /root canal|\brct\b|रूट कॅनाल|रूट कैनाल/i],
  ["extraction", /extract|काढ|खींच/i],
  ["implant", /implant|इम्प्लांट/i],
  ["scaling", /scal|पॉलिश|स्केलिंग/i],
];

/**
 * Infer the post-op care procedure key from an appointment treatment label.
 * Returns `null` when the treatment does not match a post-op guide.
 */
export function inferProcedureKey(treatment: string): CareProcedureKey | null {
  const label = stripControlChars(treatment).trim();
  if (!label) return null;
  for (const [key, pattern] of TREATMENT_KEYWORDS) {
    if (pattern.test(label)) return key;
  }
  return null;
}

/**
 * Best quick-send shortcut for an appointment treatment: a post-op care
 * guide when a procedure matches, a crown/aligner follow-up reminder for
 * crown/aligner labels, otherwise `null` (use the generic care template
 * manually or the feedback shortcut instead).
 */
export function quickSendShortcutFor(
  treatment: string,
): { template: CareTemplateId; procedure?: CareProcedureKey } | null {
  const key = inferProcedureKey(treatment);
  if (key) return { template: "post_op", procedure: key };
  const label = stripControlChars(treatment).trim().toLowerCase();
  if (/crown|zirconia|aligner|क्राउन|अलाइनर/.test(label)) {
    return { template: "followup" };
  }
  return null;
}
