/**
 * Clinical Before/After Smile Gallery categories, constants, and embedded
 * lightweight SVG clinical preview artworks for the 3 seeded demo cases.
 *
 * All demo assets are pure vector data URIs (zero network fetches, zero
 * external images, zero emojis) tagged `isDemoCase: true` so clinicians can
 * swap them with real compressed patient photos in 1 click from `/admin`.
 */

/** Maximum number of Smile Gallery cases permitted in the local store. */
export const MAX_SMILE_CASES = 6;

/** Curated clinical treatment category options for the Smile Gallery form. */
export const SMILE_CATEGORIES = [
  "Dental Implants",
  "Smile Design & Veneers",
  "Invisible Aligners",
  "Full Mouth Rehab",
  "Teeth Whitening",
  "Restorative Care",
] as const;

/** Union of standard Smile Gallery category labels. */
export type SmileCategory = (typeof SMILE_CATEGORIES)[number];

/** Encode a static clinical SVG diagram into a deterministic UTF-8 data URI. */
function encodeSvgDataUrl(svg: string): string {
  const compact = svg.replace(/\s{2,}/g, " ").trim();
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(compact)}`;
}

/* --------------------------------------------------------------------------
 * Demo Case 1 — Dental Implants (Missing Lower Molar -> Titanium Implant)
 * -------------------------------------------------------------------------- */

const IMPLANT_BEFORE_SVG = encodeSvgDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 562" width="900" height="562">
  <defs>
    <radialGradient id="bg-imp-b" cx="50%" cy="42%" r="65%">
      <stop offset="0%" stop-color="#1E293B"/>
      <stop offset="65%" stop-color="#0F172A"/>
      <stop offset="100%" stop-color="#060B14"/>
    </radialGradient>
    <linearGradient id="tooth-b" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#E2E8F0"/>
      <stop offset="60%" stop-color="#CBD5E1"/>
      <stop offset="100%" stop-color="#94A3B8"/>
    </linearGradient>
    <linearGradient id="gum-b" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#475569" stop-opacity="0.55"/>
      <stop offset="100%" stop-color="#0F172A" stop-opacity="0.95"/>
    </linearGradient>
    <linearGradient id="root-b" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#94A3B8" stop-opacity="0.65"/>
      <stop offset="100%" stop-color="#475569" stop-opacity="0.2"/>
    </linearGradient>
  </defs>
  <rect width="900" height="562" fill="url(#bg-imp-b)"/>
  <g stroke="#334155" stroke-opacity="0.35" stroke-width="1">
    <line x1="80" y1="312" x2="820" y2="312" stroke-dasharray="6 8"/>
    <line x1="450" y1="110" x2="450" y2="470" stroke-dasharray="4 10"/>
  </g>
  <!-- Alveolar arch & subtle bone resorption dip -->
  <path d="M 60 326 Q 190 318 335 322 Q 450 356 565 322 Q 710 318 840 326 L 840 562 L 60 562 Z" fill="url(#gum-b)"/>
  <path d="M 60 326 Q 190 318 335 322 Q 450 356 565 322 Q 710 318 840 326" fill="none" stroke="#F97316" stroke-opacity="0.5" stroke-width="2.5"/>
  <!-- Left molar root & crown -->
  <path d="M 128 318 L 116 440 Q 134 452 152 436 L 178 360 L 204 436 Q 222 452 240 440 L 228 318 Z" fill="url(#root-b)"/>
  <path d="M 110 228 C 110 198 145 190 176 202 C 207 190 242 198 242 228 L 236 318 C 218 332 134 332 116 318 Z" fill="url(#tooth-b)" stroke="#94A3B8" stroke-width="1.5"/>
  <!-- Left premolar (slightly drifted right) -->
  <g transform="translate(274 202) rotate(5 42 110)">
    <path d="M 18 118 L 32 238 Q 46 250 60 238 L 68 118 Z" fill="url(#root-b)"/>
    <path d="M 4 36 C 4 8 34 0 44 10 C 56 0 82 8 82 36 L 76 118 C 60 128 24 128 8 118 Z" fill="url(#tooth-b)" stroke="#94A3B8" stroke-width="1.5"/>
  </g>
  <!-- Missing molar site indicator -->
  <rect x="380" y="188" width="140" height="148" rx="22" fill="none" stroke="#F97316" stroke-opacity="0.72" stroke-width="2.5" stroke-dasharray="9 7"/>
  <path d="M 426 238 L 474 286 M 474 238 L 426 286" stroke="#FB923C" stroke-opacity="0.75" stroke-width="3" stroke-linecap="round"/>
  <text x="450" y="388" text-anchor="middle" fill="#FDBA74" font-family="ui-monospace, SFMono-Regular, monospace" font-size="14" font-weight="600" letter-spacing="2">MISSING MOLAR SITE</text>
  <!-- Right premolar (slightly drifted left) -->
  <g transform="translate(546 202) rotate(-5 42 110)">
    <path d="M 16 118 L 28 238 Q 42 250 56 238 L 68 118 Z" fill="url(#root-b)"/>
    <path d="M 4 36 C 4 8 30 0 42 10 C 52 0 82 8 82 36 L 76 118 C 60 128 24 128 8 118 Z" fill="url(#tooth-b)" stroke="#94A3B8" stroke-width="1.5"/>
  </g>
  <!-- Right molar -->
  <path d="M 672 318 L 660 440 Q 678 452 696 436 L 722 360 L 748 436 Q 766 452 784 440 L 772 318 Z" fill="url(#root-b)"/>
  <path d="M 658 228 C 658 198 693 190 724 202 C 755 190 790 198 790 228 L 784 318 C 766 332 682 332 664 318 Z" fill="url(#tooth-b)" stroke="#94A3B8" stroke-width="1.5"/>
</svg>
`);

const IMPLANT_AFTER_SVG = encodeSvgDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 562" width="900" height="562">
  <defs>
    <radialGradient id="bg-imp-a" cx="50%" cy="42%" r="65%">
      <stop offset="0%" stop-color="#0E3454"/>
      <stop offset="56%" stop-color="#0A1B33"/>
      <stop offset="100%" stop-color="#060B14"/>
    </radialGradient>
    <radialGradient id="halo-imp-a" cx="50%" cy="48%" r="36%">
      <stop offset="0%" stop-color="#38BDF8" stop-opacity="0.34"/>
      <stop offset="58%" stop-color="#10B981" stop-opacity="0.14"/>
      <stop offset="100%" stop-color="#38BDF8" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="tooth-a" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#FFFFFF"/>
      <stop offset="52%" stop-color="#F1F5F9"/>
      <stop offset="100%" stop-color="#CBD5E1"/>
    </linearGradient>
    <linearGradient id="ti-screw" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#38BDF8"/>
      <stop offset="48%" stop-color="#E0F2FE"/>
      <stop offset="100%" stop-color="#0284C7"/>
    </linearGradient>
    <linearGradient id="gum-a" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#0F766E" stop-opacity="0.48"/>
      <stop offset="100%" stop-color="#061426" stop-opacity="0.96"/>
    </linearGradient>
    <linearGradient id="root-a" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#CBD5E1" stop-opacity="0.58"/>
      <stop offset="100%" stop-color="#475569" stop-opacity="0.18"/>
    </linearGradient>
  </defs>
  <rect width="900" height="562" fill="url(#bg-imp-a)"/>
  <rect width="900" height="562" fill="url(#halo-imp-a)"/>
  <g stroke="#38BDF8" stroke-opacity="0.28" stroke-width="1.2">
    <line x1="80" y1="196" x2="820" y2="196" stroke-dasharray="6 8"/>
    <line x1="450" y1="100" x2="450" y2="490" stroke-dasharray="4 8"/>
  </g>
  <!-- Restored even alveolar crest -->
  <path d="M 60 320 Q 450 310 840 320 L 840 562 L 60 562 Z" fill="url(#gum-a)"/>
  <path d="M 60 320 Q 450 310 840 320" fill="none" stroke="#10B981" stroke-opacity="0.68" stroke-width="2.5"/>
  <!-- Adjacent upright teeth -->
  <path d="M 128 318 L 116 440 Q 134 452 152 436 L 178 360 L 204 436 Q 222 452 240 440 L 228 318 Z" fill="url(#root-a)"/>
  <path d="M 110 228 C 110 198 145 190 176 202 C 207 190 242 198 242 228 L 236 318 C 218 332 134 332 116 318 Z" fill="url(#tooth-a)" stroke="#BAE6FD" stroke-width="1.4"/>
  <g transform="translate(272 200)">
    <path d="M 18 118 L 32 238 Q 46 250 60 238 L 68 118 Z" fill="url(#root-a)"/>
    <path d="M 4 36 C 4 8 34 0 44 10 C 56 0 82 8 82 36 L 76 118 C 60 128 24 128 8 118 Z" fill="url(#tooth-a)" stroke="#BAE6FD" stroke-width="1.4"/>
  </g>
  <!-- Titanium threaded fixture + custom abutment -->
  <rect x="421" y="328" width="58" height="126" rx="18" fill="url(#ti-screw)" opacity="0.95"/>
  <g stroke="#0C4A6E" stroke-width="4" stroke-linecap="round" opacity="0.72">
    <line x1="418" y1="348" x2="482" y2="354"/>
    <line x1="418" y1="368" x2="482" y2="374"/>
    <line x1="420" y1="388" x2="480" y2="394"/>
    <line x1="423" y1="408" x2="477" y2="414"/>
    <line x1="427" y1="428" x2="473" y2="434"/>
  </g>
  <rect x="428" y="302" width="44" height="32" rx="6" fill="#E0F2FE" stroke="#38BDF8" stroke-width="1.5"/>
  <!-- Luminous zirconia crown seated perfectly -->
  <path d="M 382 224 C 382 192 418 184 450 197 C 482 184 518 192 518 224 L 510 314 C 492 328 408 328 390 314 Z" fill="url(#tooth-a)" stroke="#38BDF8" stroke-width="2.5"/>
  <ellipse cx="424" cy="222" rx="16" ry="8" fill="#FFFFFF" opacity="0.88" transform="rotate(-18 424 222)"/>
  <circle cx="450" cy="480" r="5" fill="#10B981"/>
  <text x="450" y="508" text-anchor="middle" fill="#6EE7B7" font-family="ui-monospace, SFMono-Regular, monospace" font-size="14" font-weight="600" letter-spacing="2">OSSEOINTEGRATED IMPLANT &amp; CROWN</text>
  <g transform="translate(546 200)">
    <path d="M 16 118 L 28 238 Q 42 250 56 238 L 68 118 Z" fill="url(#root-a)"/>
    <path d="M 4 36 C 4 8 30 0 42 10 C 52 0 82 8 82 36 L 76 118 C 60 128 24 128 8 118 Z" fill="url(#tooth-a)" stroke="#BAE6FD" stroke-width="1.4"/>
  </g>
  <path d="M 672 318 L 660 440 Q 678 452 696 436 L 722 360 L 748 436 Q 766 452 784 440 L 772 318 Z" fill="url(#root-a)"/>
  <path d="M 658 228 C 658 198 693 190 724 202 C 755 190 790 198 790 228 L 784 318 C 766 332 682 332 664 318 Z" fill="url(#tooth-a)" stroke="#BAE6FD" stroke-width="1.4"/>
</svg>
`);

/* --------------------------------------------------------------------------
 * Demo Case 2 — Smile Design & Veneers (Diastema + Shade -> Balanced Arch)
 * -------------------------------------------------------------------------- */

const VENEER_BEFORE_SVG = encodeSvgDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 562" width="900" height="562">
  <defs>
    <radialGradient id="bg-ven-b" cx="50%" cy="46%" r="68%">
      <stop offset="0%" stop-color="#27272A"/>
      <stop offset="68%" stop-color="#111827"/>
      <stop offset="100%" stop-color="#060B14"/>
    </radialGradient>
    <linearGradient id="lip-b" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#881337" stop-opacity="0.5"/>
      <stop offset="100%" stop-color="#4C0519" stop-opacity="0.82"/>
    </linearGradient>
    <linearGradient id="enamel-warm" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#E7DEC8"/>
      <stop offset="65%" stop-color="#CFC2A3"/>
      <stop offset="100%" stop-color="#A89B7E"/>
    </linearGradient>
  </defs>
  <rect width="900" height="562" fill="url(#bg-ven-b)"/>
  <!-- Soft oral cavity silhouette -->
  <path d="M 85 278 Q 450 112 815 278 Q 450 448 85 278 Z" fill="#1E1B24" stroke="#FB7185" stroke-opacity="0.28" stroke-width="2"/>
  <path d="M 85 278 Q 450 172 815 278 Q 450 205 85 278 Z" fill="url(#lip-b)"/>
  <!-- Upper anterior teeth with midline diastema & uneven incisal heights -->
  <g stroke="#94886E" stroke-width="1.5">
    <path d="M 180 226 C 180 206 232 206 238 228 L 234 316 C 218 326 196 322 184 304 Z" fill="url(#enamel-warm)"/>
    <path d="M 248 220 C 248 198 318 198 324 222 L 320 330 C 296 340 264 338 250 322 Z" fill="url(#enamel-warm)"/>
    <!-- Central incisor left (slightly chipped edge) -->
    <path d="M 336 210 C 336 184 426 184 432 212 L 428 346 L 402 338 L 368 352 L 338 342 Z" fill="url(#enamel-warm)"/>
    <!-- Central incisor right with midline gap -->
    <path d="M 468 210 C 468 184 558 184 564 212 L 560 350 L 520 356 L 474 344 Z" fill="url(#enamel-warm)"/>
    <path d="M 576 220 C 576 198 646 198 652 222 L 648 322 C 628 334 596 334 578 320 Z" fill="url(#enamel-warm)"/>
    <path d="M 662 226 C 662 206 714 206 720 228 L 716 306 C 700 322 678 326 666 314 Z" fill="url(#enamel-warm)"/>
  </g>
  <!-- Highlight gap & uneven margin -->
  <line x1="450" y1="194" x2="450" y2="368" stroke="#F97316" stroke-width="2.5" stroke-dasharray="6 6"/>
  <path d="M 185 356 Q 450 374 715 356" fill="none" stroke="#F97316" stroke-opacity="0.52" stroke-width="2" stroke-dasharray="8 8"/>
  <text x="450" y="458" text-anchor="middle" fill="#FDBA74" font-family="ui-monospace, SFMono-Regular, monospace" font-size="14" font-weight="600" letter-spacing="2">MIDLINE GAP &amp; SHADE VARIANCE</text>
</svg>
`);

const VENEER_AFTER_SVG = encodeSvgDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 562" width="900" height="562">
  <defs>
    <radialGradient id="bg-ven-a" cx="50%" cy="46%" r="68%">
      <stop offset="0%" stop-color="#132D4A"/>
      <stop offset="62%" stop-color="#0C1930"/>
      <stop offset="100%" stop-color="#060B14"/>
    </radialGradient>
    <radialGradient id="glow-ven-a" cx="50%" cy="48%" r="42%">
      <stop offset="0%" stop-color="#38BDF8" stop-opacity="0.28"/>
      <stop offset="100%" stop-color="#38BDF8" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="lip-a" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#0F766E" stop-opacity="0.46"/>
      <stop offset="100%" stop-color="#0E3B43" stop-opacity="0.72"/>
    </linearGradient>
    <linearGradient id="enamel-porcelain" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#FFFFFF"/>
      <stop offset="58%" stop-color="#F8FAFC"/>
      <stop offset="100%" stop-color="#DCE8F4"/>
    </linearGradient>
  </defs>
  <rect width="900" height="562" fill="url(#bg-ven-a)"/>
  <rect width="900" height="562" fill="url(#glow-ven-a)"/>
  <path d="M 85 278 Q 450 112 815 278 Q 450 448 85 278 Z" fill="#0A1A2B" stroke="#38BDF8" stroke-opacity="0.4" stroke-width="2"/>
  <path d="M 85 278 Q 450 172 815 278 Q 450 205 85 278 Z" fill="url(#lip-a)"/>
  <!-- Symmetrical golden-proportion porcelain veneers -->
  <g stroke="#BAE6FD" stroke-width="1.6">
    <path d="M 164 226 C 164 202 228 202 234 226 L 230 326 C 212 340 182 338 168 320 Z" fill="url(#enamel-porcelain)"/>
    <path d="M 238 214 C 238 190 320 190 326 214 L 322 340 C 296 356 260 356 242 338 Z" fill="url(#enamel-porcelain)"/>
    <path d="M 330 204 C 330 180 440 180 446 204 L 444 354 C 414 370 356 370 334 352 Z" fill="url(#enamel-porcelain)"/>
    <path d="M 454 204 C 454 180 564 180 570 204 L 566 352 C 544 370 486 370 456 354 Z" fill="url(#enamel-porcelain)"/>
    <path d="M 574 214 C 574 190 656 190 662 214 L 658 338 C 640 356 604 356 578 340 Z" fill="url(#enamel-porcelain)"/>
    <path d="M 666 226 C 666 202 730 202 736 226 L 732 320 C 718 338 688 340 670 326 Z" fill="url(#enamel-porcelain)"/>
  </g>
  <!-- Porcelain specular sheen -->
  <g fill="#FFFFFF" opacity="0.88">
    <ellipse cx="364" cy="240" rx="14" ry="28"/>
    <ellipse cx="488" cy="240" rx="14" ry="28"/>
    <ellipse cx="268" cy="248" rx="10" ry="22"/>
    <ellipse cx="604" cy="248" rx="10" ry="22"/>
  </g>
  <path d="M 170 342 Q 450 388 730 342" fill="none" stroke="#10B981" stroke-opacity="0.78" stroke-width="2.5"/>
  <text x="450" y="458" text-anchor="middle" fill="#6EE7B7" font-family="ui-monospace, SFMono-Regular, monospace" font-size="14" font-weight="600" letter-spacing="2">BALANCED PORCELAIN VENEER ARC</text>
</svg>
`);

/* --------------------------------------------------------------------------
 * Demo Case 3 — Invisible Aligners (Anterior Crowding -> Aligned Arch)
 * -------------------------------------------------------------------------- */

const ALIGNER_BEFORE_SVG = encodeSvgDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 562" width="900" height="562">
  <defs>
    <radialGradient id="bg-ali-b" cx="50%" cy="54%" r="68%">
      <stop offset="0%" stop-color="#1E293B"/>
      <stop offset="68%" stop-color="#0F172A"/>
      <stop offset="100%" stop-color="#060B14"/>
    </radialGradient>
    <linearGradient id="arch-tooth-b" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#E2E8F0"/>
      <stop offset="100%" stop-color="#94A3B8"/>
    </linearGradient>
  </defs>
  <rect width="900" height="562" fill="url(#bg-ali-b)"/>
  <!-- Target ideal curve dashed -->
  <path d="M 218 446 C 218 148 682 148 682 446" fill="none" stroke="#38BDF8" stroke-opacity="0.45" stroke-width="2.5" stroke-dasharray="9 8"/>
  <!-- Crowded / rotated occlusal tooth silhouettes -->
  <g fill="url(#arch-tooth-b)" stroke="#64748B" stroke-width="2">
    <rect x="192" y="388" width="66" height="56" rx="18" transform="rotate(-12 225 416)"/>
    <rect x="206" y="320" width="60" height="54" rx="16" transform="rotate(-24 236 347)"/>
    <rect x="236" y="254" width="54" height="48" rx="14" transform="rotate(-38 263 278)"/>
    <rect x="292" y="198" width="56" height="42" rx="12" transform="rotate(-18 320 219)"/>
    <rect x="356" y="190" width="62" height="36" rx="10" transform="rotate(14 387 208)"/>
    <rect x="424" y="172" width="64" height="36" rx="10" transform="rotate(-16 456 190)"/>
    <rect x="492" y="192" width="60" height="36" rx="10" transform="rotate(19 522 210)"/>
    <rect x="556" y="206" width="56" height="42" rx="12" transform="rotate(28 584 227)"/>
    <rect x="610" y="258" width="54" height="48" rx="14" transform="rotate(34 637 282)"/>
    <rect x="634" y="320" width="60" height="54" rx="16" transform="rotate(20 664 347)"/>
    <rect x="642" y="388" width="66" height="56" rx="18" transform="rotate(10 675 416)"/>
  </g>
  <!-- Movement vector indicators -->
  <g stroke="#F97316" stroke-width="2.5" stroke-linecap="round">
    <line x1="387" y1="226" x2="387" y2="180"/>
    <line x1="456" y1="208" x2="456" y2="162"/>
    <line x1="522" y1="228" x2="522" y2="182"/>
  </g>
  <text x="450" y="492" text-anchor="middle" fill="#FDBA74" font-family="ui-monospace, SFMono-Regular, monospace" font-size="14" font-weight="600" letter-spacing="2">PRE-ALIGNER ANTERIOR CROWDING</text>
</svg>
`);

const ALIGNER_AFTER_SVG = encodeSvgDataUrl(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 562" width="900" height="562">
  <defs>
    <radialGradient id="bg-ali-a" cx="50%" cy="54%" r="68%">
      <stop offset="0%" stop-color="#0D3B5E"/>
      <stop offset="62%" stop-color="#0A1A32"/>
      <stop offset="100%" stop-color="#060B14"/>
    </radialGradient>
    <radialGradient id="halo-ali-a" cx="50%" cy="46%" r="44%">
      <stop offset="0%" stop-color="#38BDF8" stop-opacity="0.34"/>
      <stop offset="100%" stop-color="#10B981" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="arch-tooth-a" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#FFFFFF"/>
      <stop offset="100%" stop-color="#DBEAFE"/>
    </linearGradient>
    <linearGradient id="tray-sheen" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#38BDF8" stop-opacity="0.38"/>
      <stop offset="50%" stop-color="#FFFFFF" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#10B981" stop-opacity="0.36"/>
    </linearGradient>
  </defs>
  <rect width="900" height="562" fill="url(#bg-ali-a)"/>
  <rect width="900" height="562" fill="url(#halo-ali-a)"/>
  <!-- Translucent clear aligner tray envelope -->
  <path d="M 186 452 C 186 122 714 122 714 452 L 620 452 C 620 226 280 226 280 452 Z" fill="url(#tray-sheen)" stroke="#7DD3FC" stroke-width="2.5"/>
  <!-- Symmetrically aligned parabolic arch -->
  <g fill="url(#arch-tooth-a)" stroke="#38BDF8" stroke-width="1.8">
    <rect x="196" y="388" width="68" height="54" rx="18" transform="rotate(-6 230 415)"/>
    <rect x="206" y="322" width="62" height="52" rx="16" transform="rotate(-14 237 348)"/>
    <rect x="228" y="258" width="56" height="46" rx="14" transform="rotate(-28 256 281)"/>
    <rect x="274" y="204" width="56" height="40" rx="12" transform="rotate(-40 302 224)"/>
    <rect x="336" y="170" width="62" height="36" rx="10" transform="rotate(-16 367 188)"/>
    <rect x="414" y="156" width="72" height="38" rx="11"/>
    <rect x="502" y="170" width="62" height="36" rx="10" transform="rotate(16 533 188)"/>
    <rect x="570" y="204" width="56" height="40" rx="12" transform="rotate(40 598 224)"/>
    <rect x="616" y="258" width="56" height="46" rx="14" transform="rotate(28 644 281)"/>
    <rect x="632" y="322" width="62" height="52" rx="16" transform="rotate(14 663 348)"/>
    <rect x="636" y="388" width="68" height="54" rx="18" transform="rotate(6 670 415)"/>
  </g>
  <!-- Harmony arch centerline -->
  <path d="M 228 430 C 228 158 672 158 672 430" fill="none" stroke="#10B981" stroke-opacity="0.82" stroke-width="2.5"/>
  <text x="450" y="492" text-anchor="middle" fill="#6EE7B7" font-family="ui-monospace, SFMono-Regular, monospace" font-size="14" font-weight="600" letter-spacing="2">ALIGNED ARCH &amp; CLEAR RETAINER</text>
</svg>
`);

/** Built-in trusted SVG data URLs used exclusively by the 3 seeded demo cases. */
export const DEMO_SMILE_IMAGES = {
  implantBefore: IMPLANT_BEFORE_SVG,
  implantAfter: IMPLANT_AFTER_SVG,
  veneerBefore: VENEER_BEFORE_SVG,
  veneerAfter: VENEER_AFTER_SVG,
  alignerBefore: ALIGNER_BEFORE_SVG,
  alignerAfter: ALIGNER_AFTER_SVG,
} as const;

/** Exact allowlist set used by store hydration to keep SVG handling airtight. */
export const TRUSTED_DEMO_IMAGE_SET = new Set<string>(
  Object.values(DEMO_SMILE_IMAGES),
);

/** Return true when an image URL matches one of the built-in trusted demo SVGs. */
export function isTrustedDemoSmileImage(url: string): boolean {
  return TRUSTED_DEMO_IMAGE_SET.has(url);
}
