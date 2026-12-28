"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useId } from "react";
import type { TreatmentId } from "@/lib/treatments";
import { EASE, INSTANT, SPRING } from "@/lib/motion";

/** Props for the TreatmentArtwork colorful glossy studio SVG renderer. */
export interface TreatmentArtworkProps {
  /** Active treatment identifier determining which studio illustration renders. */
  treatmentId: TreatmentId;
  /** Accessible description read by screen readers for the diagram. */
  label: string;
  /** Primary theme-aware hex accent color (cyan/sky). */
  accent: string;
  /** Secondary clinical emerald hex color for comfort and sealed states. */
  emerald: string;
  /** Light-mode flag for high-contrast adaptive micro-telemetry pills. */
  isLight?: boolean;
}

const ARCH_TOOTH_SHAPES = [
  { cx: 88, cy: 96, w: 20, h: 36, r: -16 },
  { cx: 112, cy: 89, w: 22, h: 42, r: -10 },
  { cx: 138, cy: 85, w: 23, h: 46, r: -5 },
  { cx: 165, cy: 83, w: 25, h: 50, r: -1.5 },
  { cx: 195, cy: 83, w: 25, h: 50, r: 1.5 },
  { cx: 222, cy: 85, w: 23, h: 46, r: 5 },
  { cx: 248, cy: 89, w: 22, h: 42, r: 10 },
  { cx: 272, cy: 96, w: 20, h: 36, r: 16 },
] as const;

const IMPLANT_THREADS = [111, 121, 131, 141, 151, 161, 170] as const;

const GANTRY_TICKS = Array.from({ length: 28 }, (_, idx) => {
  const angle = (idx / 28) * Math.PI * 2;
  const isMajor = idx % 7 === 0;
  const rOut = 88;
  const rIn = isMajor ? 77 : 83;
  return {
    key: idx,
    isMajor,
    x1: 180 + Math.cos(angle) * rOut,
    y1: 109 + Math.sin(angle) * rOut,
    x2: 180 + Math.cos(angle) * rIn,
    y2: 109 + Math.sin(angle) * rIn,
  };
});

/** Reusable glossy micro-telemetry SVG pill badge. */
function TelemetryPill({
  x,
  y,
  w,
  text,
  bg,
  dot,
  fg,
}: {
  x: number;
  y: number;
  w: number;
  text: string;
  bg: string;
  dot: string;
  fg: string;
}) {
  return (
    <g transform={`translate(${x}, ${y})`}>
      <rect x="0" y="0" width={w} height="19" rx="9.5" fill={bg} stroke={dot} strokeOpacity="0.45" strokeWidth="1" />
      <circle cx="9.5" cy="9.5" r="2.6" fill={dot} />
      <text
        x="16.5"
        y="12.6"
        fill={fg}
        fontSize="7.4"
        fontWeight="700"
        fontFamily="var(--font-mono)"
        letterSpacing="0.06em"
      >
        {text}
      </text>
    </g>
  );
}

/**
 * Rich, layered colorful glossy vector studio illustrations for the four
 * interactive Treatment Overview presets. Features pearl-white tooth enamel
 * shading, brushed titanium cyan implant threads, glowing 3D scanning rings,
 * and micro-telemetry pills. GPU-friendly animations; reduced-motion safe.
 */
export function TreatmentArtwork({
  treatmentId,
  label,
  accent,
  emerald,
  isLight = false,
}: TreatmentArtworkProps) {
  const reduced = useReducedMotion() === true;
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const drawTransition = reduced ? INSTANT : { duration: 0.72, ease: EASE };

  // Theme-adaptive micro-telemetry colors for crisp WCAG contrast in both modes.
  const pillColors = isLight
    ? {
        indigo: { bg: "rgba(238,242,255,0.92)", dot: "#4F46E5", fg: "#3730A3" },
        cyan: { bg: "rgba(224,242,254,0.92)", dot: "#0EA5E9", fg: "#0369A1" },
        emerald: { bg: "rgba(209,250,229,0.92)", dot: "#10B981", fg: "#047857" },
        amber: { bg: "rgba(254,243,199,0.94)", dot: "#F59E0B", fg: "#B45309" },
        violet: { bg: "rgba(237,233,254,0.92)", dot: "#7C3AED", fg: "#5B21B6" },
      }
    : {
        indigo: { bg: "rgba(30,27,75,0.82)", dot: "#818CF8", fg: "#C7D2FE" },
        cyan: { bg: "rgba(8,47,73,0.84)", dot: "#38BDF8", fg: "#BAE6FD" },
        emerald: { bg: "rgba(6,78,59,0.82)", dot: "#34D399", fg: "#A7F3D0" },
        amber: { bg: "rgba(69,26,3,0.84)", dot: "#FBBF24", fg: "#FDE68A" },
        violet: { bg: "rgba(46,16,101,0.84)", dot: "#A78BFA", fg: "#DDD6FE" },
      };

  return (
    <svg
      viewBox="0 0 360 218"
      role="img"
      aria-label={label}
      className="block h-auto w-full max-w-[390px] select-none overflow-visible"
      fill="none"
    >
      <defs>
        {/* Soft multi-hue studio atmosphere halos */}
        <radialGradient id={`halo-cyan-${uid}`} cx="50%" cy="48%" r="50%">
          <stop offset="0%" stopColor="#0EA5E9" stopOpacity="0.34" />
          <stop offset="52%" stopColor="#4F46E5" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#0EA5E9" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`halo-em-${uid}`} cx="50%" cy="52%" r="50%">
          <stop offset="0%" stopColor="#10B981" stopOpacity="0.3" />
          <stop offset="55%" stopColor="#0EA5E9" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`halo-vi-${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#8B5CF6" stopOpacity="0.34" />
          <stop offset="52%" stopColor="#0EA5E9" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#4F46E5" stopOpacity="0" />
        </radialGradient>

        {/* Pearl-white 3D tooth enamel shading */}
        <linearGradient id={`enamel-${uid}`} x1="15%" y1="0%" x2="88%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="46%" stopColor="#F8FAFC" />
          <stop offset="78%" stopColor="#E2E8F0" />
          <stop offset="100%" stopColor="#CBD5E1" />
        </linearGradient>
        <linearGradient id={`enamel-shine-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>

        {/* Sculpted coral-rose gum tissue */}
        <linearGradient id={`gum-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FDA4AF" />
          <stop offset="48%" stopColor="#FB7185" />
          <stop offset="100%" stopColor="#E11D48" />
        </linearGradient>

        {/* Warm translucent jawbone cross-section */}
        <linearGradient id={`bone-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#E0E7FF" stopOpacity="0.46" />
          <stop offset="50%" stopColor="#C7D2FE" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#94A3B8" stopOpacity="0.2" />
        </linearGradient>

        {/* Brushed titanium cyan-cobalt implant screw */}
        <linearGradient id={`ti-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#1E3A8A" />
          <stop offset="22%" stopColor="#0284C7" />
          <stop offset="42%" stopColor="#E0F2FE" />
          <stop offset="62%" stopColor="#38BDF8" />
          <stop offset="86%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#1E293B" />
        </linearGradient>
        <linearGradient id={`abut-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#475569" />
          <stop offset="30%" stopColor="#E2E8F0" />
          <stop offset="52%" stopColor="#FFFFFF" />
          <stop offset="76%" stopColor="#94A3B8" />
          <stop offset="100%" stopColor="#334155" />
        </linearGradient>

        {/* Luminous canal & laser beam gradients */}
        <linearGradient id={`canal-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#0EA5E9" />
          <stop offset="60%" stopColor="#10B981" />
          <stop offset="100%" stopColor="#34D399" />
        </linearGradient>
        <linearGradient id={`aligner-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.34" />
          <stop offset="48%" stopColor="#FFFFFF" stopOpacity="0.24" />
          <stop offset="100%" stopColor="#A78BFA" stopOpacity="0.32" />
        </linearGradient>
        <linearGradient id={`beam-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.52" />
          <stop offset="52%" stopColor="#8B5CF6" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#10B981" stopOpacity="0.02" />
        </linearGradient>
        <linearGradient id={`slice-top-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#A78BFA" stopOpacity="0.26" />
          <stop offset="100%" stopColor="#4F46E5" stopOpacity="0.12" />
        </linearGradient>
        <linearGradient id={`slice-mid-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#10B981" stopOpacity="0.14" />
        </linearGradient>
        <linearGradient id={`ring-grad-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#0EA5E9" />
          <stop offset="50%" stopColor="#818CF8" />
          <stop offset="100%" stopColor="#10B981" />
        </linearGradient>
        <linearGradient id={`scan-curtain-${uid}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#38BDF8" stopOpacity="0" />
          <stop offset="50%" stopColor="#38BDF8" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
        </linearGradient>

        {/* Soft studio drop shadow */}
        <filter id={`soft-sh-${uid}`} x="-25%" y="-25%" width="150%" height="150%">
          <feDropShadow dx="0" dy="8" stdDeviation="6" floodColor="#0F172A" floodOpacity="0.22" />
        </filter>
        <filter id={`glow-lg-${uid}`} x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="3" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {treatmentId === "implants" ? (
        <g>
          {/* Ambient studio glow */}
          <ellipse cx="180" cy="112" rx="112" ry="86" fill={`url(#halo-cyan-${uid})`} />
          {/* Studio contact shadow */}
          <ellipse cx="180" cy="199" rx="78" ry="8" fill="#0F172A" fillOpacity="0.16" />

          {/* Glowing 3D tilted scanning laser ring orbiting behind implant */}
          <motion.ellipse
            cx="180"
            cy="138"
            rx="78"
            ry="22"
            stroke={`url(#ring-grad-${uid})`}
            strokeWidth="2"
            strokeDasharray="10 8"
            style={{ transformBox: "fill-box", transformOrigin: "center" }}
            animate={
              reduced
                ? { opacity: 0.55 }
                : { opacity: [0.45, 0.9, 0.45], scale: [0.97, 1.04, 0.97] }
            }
            transition={
              reduced ? INSTANT : { duration: 3.2, repeat: Infinity, ease: "easeInOut" }
            }
          />
          <motion.ellipse
            cx="180"
            cy="138"
            rx="60"
            ry="15"
            stroke="#38BDF8"
            strokeWidth="1.4"
            strokeOpacity="0.55"
            style={{ transformBox: "fill-box", transformOrigin: "center" }}
            animate={
              reduced
                ? { opacity: 0.4 }
                : { opacity: [0.65, 0.16, 0.65], scale: [0.94, 1.08, 0.94] }
            }
            transition={
              reduced ? INSTANT : { duration: 2.6, repeat: Infinity, ease: "easeInOut" }
            }
          />

          {/* Shaded alveolar jawbone cross-section */}
          <path
            d="M 86 106 C 118 96, 150 99, 180 101 C 210 99, 242 96, 274 106 L 266 176 C 240 190, 210 194, 180 194 C 150 194, 120 190, 94 176 Z"
            fill={`url(#bone-${uid})`}
            stroke="#818CF8"
            strokeOpacity="0.34"
            strokeWidth="1.2"
          />
          {/* Subtle trabecular bone highlight bands */}
          <path
            d="M 102 128 Q 180 137 258 128 M 108 152 Q 180 160 252 152 M 118 174 Q 180 181 242 174"
            stroke="#FFFFFF"
            strokeOpacity="0.38"
            strokeWidth="1.1"
            strokeLinecap="round"
          />

          {/* Sculpted glossy coral-rose gingival tissue collar */}
          <path
            d="M 68 103 C 102 86, 134 91, 158 97 Q 180 102 202 97 C 226 91, 258 86, 292 103 C 276 111, 248 112, 180 112 C 112 112, 84 111, 68 103 Z"
            fill={`url(#gum-${uid})`}
            filter={`url(#soft-sh-${uid})`}
          />
          {/* Soft pink sheen highlight across gum arch */}
          <path
            d="M 82 99 C 110 89, 136 93, 156 97 M 204 97 C 224 93, 250 89, 278 99"
            stroke="#FFE4E6"
            strokeOpacity="0.65"
            strokeWidth="2.2"
            strokeLinecap="round"
          />

          {/* 3D Titanium Grade-5 tapered implant fixture */}
          <g filter={`url(#soft-sh-${uid})`}>
            <motion.path
              d="M 162 100 L 198 100 L 189 175 Q 180 182 171 175 Z"
              fill={`url(#ti-${uid})`}
              stroke="#0284C7"
              strokeOpacity="0.55"
              strokeWidth="0.9"
              initial={{ opacity: reduced ? 1 : 0.45, scale: reduced ? 1 : 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={drawTransition}
            />
            {/* Beveled 3D helical threads (dark valley + cyan-white metallic crest) */}
            {IMPLANT_THREADS.map((y, index) => {
              const half = 19.2 - index * 1.25;
              return (
                <motion.g
                  key={y}
                  initial={{ opacity: reduced ? 1 : 0 }}
                  animate={{ opacity: 1 }}
                  transition={
                    reduced ? INSTANT : { duration: 0.25, delay: 0.14 + index * 0.04, ease: EASE }
                  }
                >
                  <line
                    x1={180 - half}
                    y1={y - 0.5}
                    x2={180 + half}
                    y2={y + 3.2}
                    stroke="#0F172A"
                    strokeOpacity="0.48"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                  />
                  <line
                    x1={180 - half}
                    y1={y - 2}
                    x2={180 + half}
                    y2={y + 1.5}
                    stroke="#BAE6FD"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                  />
                </motion.g>
              );
            })}
          </g>

          {/* Precision metallic abutment + anodized indigo seal ring */}
          <path
            d="M 165 78 L 195 78 L 192 101 L 168 101 Z"
            fill={`url(#abut-${uid})`}
          />
          <rect x="164" y="88" width="32" height="4.5" rx="2.2" fill="#4F46E5" fillOpacity="0.88" />
          <line x1="168" y1="89.5" x2="192" y2="89.5" stroke="#C7D2FE" strokeWidth="1" strokeLinecap="round" />

          {/* Pearl-white 3D glossy ceramic crown */}
          <g filter={`url(#soft-sh-${uid})`}>
            <motion.path
              d="M 149 47 C 148 27, 162 20, 173 25 C 178 27, 182 27, 187 25 C 198 20, 212 27, 211 47 C 210 64, 202 76, 195 82 L 165 82 C 158 76, 150 64, 149 47 Z"
              fill={`url(#enamel-${uid})`}
              stroke="#94A3B8"
              strokeOpacity="0.38"
              strokeWidth="1.2"
              initial={{ opacity: reduced ? 1 : 0.35, y: reduced ? 0 : -6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={drawTransition}
            />
            {/* Glossy enamel specular crescent */}
            <path
              d="M 157 45 C 157 32, 166 28, 174 32 C 168 37, 165 48, 166 64 C 161 60, 157 53, 157 45 Z"
              fill={`url(#enamel-shine-${uid})`}
            />
            <ellipse
              cx="166"
              cy="37"
              rx="4.2"
              ry="2.2"
              transform="rotate(-24 166 37)"
              fill="#FFFFFF"
            />
            {/* Subtle crown occlusal dimple shadow */}
            <path
              d="M 169 31 Q 180 35 191 31"
              stroke="#94A3B8"
              strokeOpacity="0.4"
              strokeWidth="1.3"
              strokeLinecap="round"
            />
          </g>

          {/* Front glowing 3D laser arc */}
          <path
            d="M 103 141 A 78 22 0 0 0 257 141"
            stroke={`url(#ring-grad-${uid})`}
            strokeWidth="2.4"
            strokeLinecap="round"
            filter={`url(#glow-lg-${uid})`}
          />

          {/* Micro-telemetry pills */}
          <line x1="112" y1="50" x2="147" y2="50" stroke={pillColors.indigo.dot} strokeWidth="1" strokeDasharray="2 2" />
          <circle cx="147" cy="50" r="2.6" fill={pillColors.indigo.dot} stroke="#FFFFFF" strokeWidth="1" />
          <TelemetryPill x={40} y={40} w={74} text="ZIRCONIA" {...pillColors.indigo} />

          <line x1="201" y1="138" x2="242" y2="138" stroke={pillColors.cyan.dot} strokeWidth="1" strokeDasharray="2 2" />
          <circle cx="201" cy="138" r="2.6" fill={pillColors.cyan.dot} stroke="#FFFFFF" strokeWidth="1" />
          <TelemetryPill x={242} y={128} w={78} text="TI-GRADE 5" {...pillColors.cyan} />

          <TelemetryPill x={238} y={40} w={82} text="99.2% LOCK" {...pillColors.emerald} />
        </g>
      ) : null}

      {treatmentId === "rct" ? (
        <g>
          {/* Ambient emerald-cyan studio halo */}
          <ellipse cx="180" cy="112" rx="112" ry="86" fill={`url(#halo-em-${uid})`} />
          <ellipse cx="180" cy="199" rx="76" ry="8" fill="#0F172A" fillOpacity="0.16" />

          {/* Shaded jawbone socket */}
          <path
            d="M 86 108 Q 180 96 274 108 L 266 184 Q 180 196 94 184 Z"
            fill={`url(#bone-${uid})`}
            stroke="#10B981"
            strokeOpacity="0.28"
            strokeWidth="1.2"
          />

          {/* Glossy coral-rose gingival contour */}
          <path
            d="M 68 106 C 102 92, 132 97, 152 103 Q 180 109 208 103 C 228 97, 258 92, 292 106 C 276 114, 248 115, 180 115 C 112 115, 84 114, 68 106 Z"
            fill={`url(#gum-${uid})`}
            filter={`url(#soft-sh-${uid})`}
          />
          <path
            d="M 84 102 C 110 95, 132 98, 148 102 M 212 102 C 228 98, 250 95, 276 102"
            stroke="#FFE4E6"
            strokeOpacity="0.6"
            strokeWidth="2"
            strokeLinecap="round"
          />

          {/* Pearl-white 3D anatomical molar + dual roots */}
          <g filter={`url(#soft-sh-${uid})`}>
            <motion.path
              d="M 131 56 C 131 32, 149 25, 165 31 C 174 34, 186 34, 195 31 C 211 25, 229 32, 229 56 C 229 77, 219 91, 213 105 C 221 131, 223 158, 215 179 C 211 187, 201 187, 198 178 C 192 158, 189 135, 180 125 C 171 135, 168 158, 162 178 C 159 187, 149 187, 145 179 C 137 158, 139 131, 147 105 C 141 91, 131 77, 131 56 Z"
              fill={`url(#enamel-${uid})`}
              stroke="#94A3B8"
              strokeOpacity="0.38"
              strokeWidth="1.2"
              initial={{ opacity: reduced ? 1 : 0.4 }}
              animate={{ opacity: 1 }}
              transition={drawTransition}
            />
            {/* Glossy enamel specular arc on crown */}
            <path
              d="M 140 52 C 141 37, 152 33, 162 36 C 154 42, 150 53, 150 68 C 144 65, 140 59, 140 52 Z"
              fill={`url(#enamel-shine-${uid})`}
            />
          </g>

          {/* Luminous amber-cyan pulp chamber core */}
          <path
            d="M 155 69 Q 180 60 205 69 L 199 101 Q 180 112 161 101 Z"
            fill="#0EA5E9"
            fillOpacity="0.18"
            stroke="#0EA5E9"
            strokeOpacity="0.65"
            strokeWidth="1.4"
          />
          <circle cx="180" cy="83" r="10" fill="#F59E0B" fillOpacity="0.22" />

          {/* Computerized rotary endo guide beam */}
          <motion.line
            x1="180"
            y1="12"
            x2="180"
            y2="82"
            stroke="#0EA5E9"
            strokeWidth="2.8"
            strokeLinecap="round"
            initial={{ pathLength: reduced ? 1 : 0 }}
            animate={{ pathLength: 1 }}
            transition={reduced ? INSTANT : { duration: 0.65, ease: EASE }}
            filter={`url(#glow-lg-${uid})`}
          />
          <circle cx="180" cy="14" r="4.5" fill="#4F46E5" stroke="#FFFFFF" strokeWidth="1.6" />
          {[42, 53, 64].map((y) => (
            <line key={y} x1="173" y1={y} x2="187" y2={y} stroke="#0EA5E9" strokeWidth="1.6" strokeLinecap="round" />
          ))}

          {/* Glowing cleaned emerald-cyan dual canals */}
          <motion.path
            d="M 168 82 C 163 108, 154 140, 153 175"
            stroke={`url(#canal-${uid})`}
            strokeWidth="4.6"
            strokeLinecap="round"
            initial={{ pathLength: reduced ? 1 : 0 }}
            animate={{ pathLength: 1 }}
            transition={reduced ? INSTANT : { duration: 0.85, delay: 0.14, ease: EASE }}
            filter={`url(#glow-lg-${uid})`}
          />
          <motion.path
            d="M 192 82 C 197 108, 206 140, 207 175"
            stroke={`url(#canal-${uid})`}
            strokeWidth="4.6"
            strokeLinecap="round"
            initial={{ pathLength: reduced ? 1 : 0 }}
            animate={{ pathLength: 1 }}
            transition={reduced ? INSTANT : { duration: 0.85, delay: 0.22, ease: EASE }}
            filter={`url(#glow-lg-${uid})`}
          />

          {/* Sealed apex glowing emerald comfort nodes */}
          {[153, 207].map((cx) => (
            <g key={cx}>
              <motion.circle
                cx={cx}
                cy="175"
                r="10"
                stroke="#10B981"
                strokeWidth="1.8"
                style={{ transformBox: "fill-box", transformOrigin: "center" }}
                initial={reduced ? { scale: 1, opacity: 0.45 } : { scale: 0.65, opacity: 0.7 }}
                animate={
                  reduced
                    ? { scale: 1, opacity: 0.45 }
                    : { scale: [0.7, 1.6], opacity: [0.7, 0] }
                }
                transition={
                  reduced ? INSTANT : { duration: 2.5, repeat: Infinity, ease: "easeOut" }
                }
              />
              <motion.circle
                cx={cx}
                cy="175"
                r="5.2"
                fill="#10B981"
                stroke="#ECFDF5"
                strokeWidth="1.6"
                initial={{ scale: reduced ? 1 : 0 }}
                animate={{ scale: 1 }}
                transition={reduced ? INSTANT : { ...SPRING.pop, delay: 0.36 }}
              />
            </g>
          ))}

          {/* Micro-telemetry pills */}
          <TelemetryPill x={34} y={44} w={74} text="1-SITTING" {...pillColors.cyan} />
          <TelemetryPill x={246} y={44} w={82} text="ROTARY ENDO" {...pillColors.amber} />
          <line x1="213" y1="175" x2="242" y2="175" stroke={pillColors.emerald.dot} strokeWidth="1" strokeDasharray="2 2" />
          <TelemetryPill x={242} y={165} w={86} text="APEX LOCKED" {...pillColors.emerald} />
        </g>
      ) : null}

      {treatmentId === "aligners" ? (
        <g>
          {/* Ambient cyan-violet halo */}
          <ellipse cx="180" cy="106" rx="134" ry="70" fill={`url(#halo-cyan-${uid})`} />
          <ellipse cx="180" cy="186" rx="108" ry="9" fill="#0F172A" fillOpacity="0.14" />

          {/* Glowing perspective dental platform arc */}
          <path
            d="M 56 156 Q 180 184 304 156"
            stroke={`url(#ring-grad-${uid})`}
            strokeOpacity="0.45"
            strokeWidth="1.6"
            strokeDasharray="6 6"
          />

          {/* Sculpted coral-rose gumline ridge behind upper teeth */}
          <path
            d="M 74 96 Q 180 56 286 96 L 282 112 Q 180 76 78 112 Z"
            fill={`url(#gum-${uid})`}
            fillOpacity="0.88"
          />

          {/* 8 glossy sculpted pearl-white arch teeth */}
          {ARCH_TOOTH_SHAPES.map((tooth, index) => (
            <motion.g
              key={index}
              transform={`rotate(${tooth.r} ${tooth.cx} ${tooth.cy})`}
              initial={{ opacity: reduced ? 1 : 0, y: reduced ? 0 : 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={reduced ? INSTANT : { duration: 0.42, delay: 0.045 * index, ease: EASE }}
            >
              <rect
                x={tooth.cx - tooth.w / 2}
                y={tooth.cy - tooth.h / 2}
                width={tooth.w}
                height={tooth.h}
                rx={tooth.w * 0.42}
                fill={`url(#enamel-${uid})`}
                stroke="#CBD5E1"
                strokeWidth="0.9"
              />
              <rect
                x={tooth.cx - tooth.w * 0.3}
                y={tooth.cy - tooth.h * 0.36}
                width={tooth.w * 0.24}
                height={tooth.h * 0.56}
                rx={tooth.w * 0.12}
                fill="#FFFFFF"
                fillOpacity="0.85"
              />
            </motion.g>
          ))}

          {/* Iridescent crystal-clear aligner shell overlay */}
          <motion.path
            d="M 68 106 Q 82 54 180 50 Q 278 54 292 106 Q 276 138 180 138 Q 84 138 68 106 Z"
            fill={`url(#aligner-${uid})`}
            stroke="#38BDF8"
            strokeOpacity="0.72"
            strokeWidth="1.8"
            initial={{ pathLength: reduced ? 1 : 0, opacity: reduced ? 1 : 0.4 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={drawTransition}
          />
          {/* Specular white glass shine arc across aligner */}
          <path
            d="M 88 86 Q 134 58 206 58"
            stroke="#FFFFFF"
            strokeOpacity="0.75"
            strokeWidth="3.2"
            strokeLinecap="round"
          />

          {/* Glowing incisal alignment spline */}
          <motion.path
            d="M 86 112 Q 180 140 274 112"
            stroke="#10B981"
            strokeWidth="2.2"
            strokeLinecap="round"
            initial={{ pathLength: reduced ? 1 : 0 }}
            animate={{ pathLength: 1 }}
            transition={reduced ? INSTANT : { duration: 0.9, delay: 0.24, ease: EASE }}
            filter={`url(#glow-lg-${uid})`}
          />

          {/* Alignment landmark nodes */}
          {[
            [102, 115],
            [132, 124],
            [162, 128],
            [198, 128],
            [228, 124],
            [258, 115],
          ].map(([cx, cy], idx) => (
            <motion.circle
              key={idx}
              cx={cx}
              cy={cy}
              r="3.8"
              fill={idx === 2 || idx === 3 ? "#10B981" : "#0EA5E9"}
              stroke="#FFFFFF"
              strokeWidth="1.3"
              initial={{ scale: reduced ? 1 : 0 }}
              animate={{ scale: 1 }}
              transition={reduced ? INSTANT : { ...SPRING.pop, delay: 0.25 + idx * 0.04 }}
            />
          ))}

          {/* Animated 3D optical laser scan plane */}
          <motion.g
            animate={reduced ? { x: 0, opacity: 0.55 } : { x: [-94, 94, -94], opacity: [0.35, 0.95, 0.35] }}
            transition={reduced ? INSTANT : { duration: 4.8, repeat: Infinity, ease: "easeInOut" }}
          >
            <rect x="164" y="40" width="32" height="106" fill={`url(#scan-curtain-${uid})`} />
            <line x1="180" y1="38" x2="180" y2="148" stroke="#38BDF8" strokeWidth="2.1" filter={`url(#glow-lg-${uid})`} />
          </motion.g>

          {/* Micro-telemetry pills */}
          <TelemetryPill x={46} y={24} w={86} text="0.15 MM TRAY" {...pillColors.cyan} />
          <TelemetryPill x={230} y={24} w={82} text="ZERO PUTTY" {...pillColors.violet} />
          <TelemetryPill x={132} y={176} w={96} text="3D OPTICAL MESH" {...pillColors.emerald} />
        </g>
      ) : null}

      {treatmentId === "cbct" ? (
        <g>
          {/* Ambient violet-indigo-cyan studio glow */}
          <ellipse cx="180" cy="109" rx="116" ry="88" fill={`url(#halo-vi-${uid})`} />

          {/* Concentric metallic gantry calibration rings */}
          <circle cx="180" cy="109" r="88" stroke="#8B5CF6" strokeOpacity="0.28" strokeWidth="1.4" />
          <circle cx="180" cy="109" r="70" stroke="#0EA5E9" strokeOpacity="0.34" strokeWidth="1.2" strokeDasharray="4 4" />
          <circle cx="180" cy="109" r="50" stroke="#10B981" strokeOpacity="0.32" strokeWidth="1.2" />

          {/* Degree ticks */}
          {GANTRY_TICKS.map((tick) => (
            <line
              key={tick.key}
              x1={tick.x1}
              y1={tick.y1}
              x2={tick.x2}
              y2={tick.y2}
              stroke={tick.isMajor ? "#7C3AED" : "#38BDF8"}
              strokeOpacity={tick.isMajor ? 0.88 : 0.42}
              strokeWidth={tick.isMajor ? 1.8 : 1}
              strokeLinecap="round"
            />
          ))}

          {/* Rotating glowing dual gantry scan arcs */}
          <motion.g
            style={{ transformBox: "fill-box", transformOrigin: "center" }}
            animate={reduced ? { rotate: 0 } : { rotate: 360 }}
            transition={reduced ? INSTANT : { duration: 14, repeat: Infinity, ease: "linear" }}
          >
            <circle
              cx="180"
              cy="109"
              r="79"
              stroke={`url(#ring-grad-${uid})`}
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeDasharray="78 418"
              filter={`url(#glow-lg-${uid})`}
            />
            <circle
              cx="180"
              cy="109"
              r="79"
              stroke="#A78BFA"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeDasharray="52 444"
              strokeDashoffset="248"
            />
          </motion.g>

          {/* Ultra-low-dose luminous volumetric cone beam */}
          <polygon points="180,20 128,136 232,136" fill={`url(#beam-${uid})`} />
          <circle cx="180" cy="20" r="6" fill="#4F46E5" stroke="#E0E7FF" strokeWidth="2" filter={`url(#glow-lg-${uid})`} />

          {/* Stacked isometric colorful diagnostic glass slice planes */}
          <motion.polygon
            points="180,68 242,92 180,116 118,92"
            fill={`url(#slice-top-${uid})`}
            stroke="#8B5CF6"
            strokeOpacity="0.72"
            strokeWidth="1.4"
            initial={{ opacity: reduced ? 0.92 : 0, y: reduced ? 0 : -6 }}
            animate={{ opacity: 0.92, y: 0 }}
            transition={reduced ? INSTANT : { duration: 0.5, ease: EASE }}
          />
          <motion.polygon
            points="180,92 246,116 180,140 114,116"
            fill={`url(#slice-mid-${uid})`}
            stroke="#0EA5E9"
            strokeOpacity="0.82"
            strokeWidth="1.6"
            initial={{ opacity: reduced ? 0.96 : 0, y: reduced ? 0 : 6 }}
            animate={{ opacity: 0.96, y: 0 }}
            transition={reduced ? INSTANT : { duration: 0.55, delay: 0.1, ease: EASE }}
          />

          {/* Glowing reconstructed dental arch inside axial plane */}
          <motion.path
            d="M 149 124 C 152 96, 165 86, 180 86 C 195 86, 208 96, 211 124"
            stroke={`url(#canal-${uid})`}
            strokeWidth="3.6"
            strokeLinecap="round"
            initial={{ pathLength: reduced ? 1 : 0 }}
            animate={{ pathLength: 1 }}
            transition={reduced ? INSTANT : { duration: 0.85, delay: 0.16, ease: EASE }}
            filter={`url(#glow-lg-${uid})`}
          />
          {[
            [154, 116],
            [161, 102],
            [170, 93],
            [180, 90],
            [190, 93],
            [199, 102],
            [206, 116],
          ].map(([cx, cy], idx) => (
            <circle
              key={idx}
              cx={cx}
              cy={cy}
              r="3"
              fill={idx === 3 ? "#FFFFFF" : "#10B981"}
              stroke={idx === 3 ? "#4F46E5" : "#ECFDF5"}
              strokeWidth="1.2"
            />
          ))}

          {/* Crosshair precision reticle */}
          <line x1="170" y1="109" x2="190" y2="109" stroke={accent} strokeWidth="1.2" />
          <line x1="180" y1="99" x2="180" y2="119" stroke={emerald} strokeWidth="1.2" />

          {/* Micro-telemetry pills */}
          <TelemetryPill x={24} y={32} w={82} text="360° VOLUME" {...pillColors.violet} />
          <TelemetryPill x={252} y={32} w={80} text="LOW-DOSE" {...pillColors.emerald} />
          <TelemetryPill x={135} y={182} w={90} text="3-PLANE SCAN" {...pillColors.indigo} />
        </g>
      ) : null}
    </svg>
  );
}
