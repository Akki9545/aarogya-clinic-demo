# GEMINI.md — Project Rules (Spatial Medical Clinic Website)

These rules are binding for every future edit in this repository. Follow them exactly.

## Stack Lock (do not deviate)

- **Framework:** Next.js App Router (`app/` directory) with strict TypeScript. No Pages Router.
- **Styling:** Tailwind CSS only. No CSS-in-JS, no styled-components, no extra CSS frameworks.
- **Motion/Animation:** Framer Motion (`framer-motion`) only. Do not add GSAP, Lottie, three.js,
  anime.js, or any other animation engine.
- **Icons:** `lucide-react` only. No icon fonts, no inline hand-drawn SVG icons for UI chrome
  (decorative SVG *graphics* like gauges, rings, sparklines, and heart paths are allowed — those
  are data/chart artwork, not icons).
- **Charts:** Hand-rolled SVG inside Framer Motion only (see `components/MotionPrimitives.tsx`).
  Do not install Recharts, Chart.js, visx, or any charting library.
- **Dependencies:** Do not add new npm packages without explicit user approval. `framer-motion`
  and `lucide-react` are the only permitted animation/icon dependencies.

## Visual & Content Rules

- **Zero emojis.** Never in code, UI copy, docs, or commit messages. Use lucide icons instead.
- **Design system:** All colors, surfaces, and effects come from `docs/DESIGN_SYSTEM.md`.
  - Spatial Dark Mode (default): obsidian canvas `#060B14`, frosted glass surfaces, specular
    top-edge borders, electric cyan `#38BDF8`, clinical emerald `#10B981`, cobalt `#2563EB`,
    warm coral `#F97316`.
  - Clinical Light Mode: white `#FFFFFF`, porcelain slate `#F8FAFC`, deep medical teal `#0F766E`.
- **Mobile-first at 360px safe:** every layout must be fully usable at 360px viewport width with
  no horizontal overflow and no tap targets under 44px. Test small components in a 360px column
  before considering them done.

## Motion & Performance Rules

- GPU-friendly animation only: animate `transform`, `opacity`, `scale`, `rotate`, `x`, `y`,
  `pathLength`, `d` (SVG path morphs via Framer), and CSS `filter` sparingly.
  Never animate `width`, `height`, `top`, `left`, `margin`, `padding`, `border-radius` on hot
  paths, or layout-triggering properties.
- Prefer `will-change` hints and transforms over repainting properties.
- Respect `prefers-reduced-motion`: every animated component must honor it via Framer Motion's
  `useReducedMotion()` (or an equivalent motion config). Reduced motion = static end states,
  no looping pulses, no springs; content must still render fully and readably.
- Springs must be tuned, not default: document `stiffness`/`damping` choices or use the shared
  presets in `lib/motion.ts`.
- Keep Framer Motion on the client side (`"use client"` components). No animation in server
  components; server components only compose.

## Code Quality Rules

- Zero placeholders, zero TODOs, no `as any`, no disabled lint rules, no commented-out code.
- All components are typed; props have JSDoc comments describing purpose, units, and behavior.
- One file one responsibility; primitives live in `components/`, shared constants in `lib/`.
- Commit messages: imperative mood, no emoji, no Co-Authored-By line unless instructed.
- Verify after changes: `npx tsc --noEmit` must pass with zero errors; `npm run lint` must pass.
