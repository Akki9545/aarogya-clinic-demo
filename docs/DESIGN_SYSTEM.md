# Design System — Spatial Medical Clinic Website

Dual-mode color system: **Spatial Dark Mode** (default, immersive "spatial" clinic interface) and
**Clinical Light Mode** (toggleable, high-legibility "clinical" interface). Both modes share the
same motion language, spacing scale, and typography; only surfaces and accents shift.

Mode switching is a class on `<html>`: `light` present = Clinical Light Mode; absent = Spatial Dark
Mode (default). The toggle must animate the crossfade with Framer Motion, never a hard swap.

---

## 1. Spatial Dark Mode (Default)

### 1.1 Canvas

| Token            | Value                | Usage                                             |
| ---------------- | -------------------- | ------------------------------------------------- |
| `canvas.base`    | `#060B14`            | Deep obsidian-slate page background (body/root)  |
| `canvas.glow`    | radial `rgba(56,189,248,0.07)` at top | Soft ambient cyan glow layered behind content |
| `text.primary`   | `#F1F5F9`            | Headlines, primary body copy                      |
| `text.secondary` | `rgba(148,163,184,0.92)` (slate-400) | Labels, captions, supporting copy       |
| `text.tertiary`  | `rgba(100,116,139,0.9)` (slate-500) | Hints, disabled, meta info               |

### 1.2 Surfaces (layered frosted glass)

| Layer      | Fill                                    | Border / spec                         | Elevation behavior                       |
| ---------- | --------------------------------------- | ------------------------------------- | ---------------------------------------- |
| `glass.1`  | `rgba(255,255,255,0.05)` + `backdrop-blur-2xl` | top edge specular `1px rgba(255,255,255,0.14)` | Base card layer; subtle inner shadow `inset 0 1px 0 rgba(255,255,255,0.04)` |
| `glass.2`  | `rgba(255,255,255,0.08)` + `backdrop-blur-2xl` | top edge specular `1px rgba(255,255,255,0.20)` | Elevated interactive cards, sliders     |
| `glass.3`  | `rgba(56,189,248,0.10)` + `backdrop-blur-2xl` | specular `1px rgba(56,189,248,0.35)` | Active/selected states, focus rings    |

- Specular rule: only the **top edge** gets the bright 1px border (`border-t` or an inset
  top highlight via `before` pseudo-element / `box-shadow inset`), never all four sides.
- Corner radius scale: `sm 8px` (chips) / `md 14px` (controls) / `lg 20px` (cards) / `full` (pill).

### 1.3 Accents

| Token            | Value      | Role                                                        |
| ---------------- | --------- | ----------------------------------------------------------- |
| `accent.cyan`    | `#38BDF8` | Electric medical cyan — primary interaction, focus, live data |
| `accent.emerald` | `#10B981` | Clinical emerald — success, available/positive health states |
| `accent.cobalt`  | `#2563EB` | Cobalt — secondary data series, depth/heat in charts        |
| `accent.coral`   | `#F97316` | Warm coral — urgency, alerts, discounts, attention          |
| `accent.onColor` | `#04121F` | Text/ink to place *on top of* solid cyan fills              |

Usage rules:

- Cyan is the **primary** accent; use it for CTAs, active states, and live telemetry.
- Emerald is reserved for "healthy/available/success" semantics (queue clear, booking done).
- Cobalt supports secondary series in data visualizations; never compete with cyan in one view.
- Coral is the only warm accent — alerts, price-drop deltas, "full house" queue warnings.
- Max 2 accents per card; primary + one semantic at most.

### 1.4 Dark-mode shadows & glows

- Elevation: `0 8px 24px rgba(2,6,17,0.55)` for glass cards.
- Accent glow: `0 0 18px rgba(56,189,248,0.35)` on active/focused accent elements.
- Glow is a **hover/active state** affordance, not ambient decoration.

---

## 2. Clinical Light Mode (Toggleable)

### 2.1 Canvas

| Token            | Value               | Usage                                          |
| ---------------- | ------------------- | ---------------------------------------------- |
| `canvas.base`    | `#FFFFFF`           | Pure white page background                     |
| `canvas.page`    | `#F8FAFC`           | Porcelain slate — body sections, card backdrops |
| `text.primary`   | `#0F172A`           | Headlines, primary body copy                   |
| `text.secondary` | `#475569`           | Labels, captions                               |
| `text.tertiary`  | `#64748B`           | Hints, meta info                               |

### 2.2 Surfaces (tactile, soft elevation)

| Layer      | Fill      | Elevation                                                        |
| ---------- | --------- | ----------------------------------------------------------------- |
| `card.1`   | `#FFFFFF` | `0 1px 2px rgba(15,23,42,0.04), 0 10px 28px rgba(15,23,42,0.06)` |
| `card.2`   | `#FFFFFF` | `0 2px 6px rgba(15,23,42,0.06), 0 18px 44px rgba(15,23,42,0.10)` |
| `inset`    | `#F8FAFC` | `inset 0 2px 6px rgba(15,23,42,0.06)` (tracks, wells, inputs)   |
| `ring`     | `#0F766E` at `20%` | 3px soft ring on focus states                            |

- Light mode uses **tactile soft shadows**, never frosted glass blur.
- Corners match the same radius scale as dark mode (`8 / 14 / 20 / full`).

### 2.3 Accents

| Token            | Value      | Role                                                         |
| ---------------- | --------- | ------------------------------------------------------------ |
| `accent.primary` | `#0F766E`  | Deep medical teal — primary interaction (replaces cyan)      |
| `accent.onColor` | `#FFFFFF`  | Ink on solid teal fills                                        |
| `accent.emerald` | `#059669`  | Success/available (emerald-600 for contrast on white)        |
| `accent.cobalt`  | `#1D4ED8`  | Secondary data series (cobalt-700 on white)                  |
| `accent.coral`   | `#EA580C`  | Urgency/alerts/discounts (orange-600 on white)               |

Light-mode rule: accent colors shift one step darker for WCAG AA contrast on `#FFFFFF`
(cyan `#38BDF8` fails as text on white — teal `#0F766E` is its light-mode counterpart).

---

## 3. Shared Tokens (both modes)

### 3.1 Typography

- Font stack: `Geist` / `Geist Mono` via `next/font` (already configured in `app/layout.tsx`).
- Scale (mobile-first at 360px):
  `12 / 14 / 16 / 20 / 28 / 40` px; tracking tight `-0.02em` on headlines.
- Numeric display (odometers, gauges, labels): `Geist Mono`, tabular-nums, `font-variant-numeric:
  tabular-nums` to prevent digit-width jitter during rolls.

### 3.2 Spacing & layout

- 4px base unit; 360px safe: `16px` gutter, `12px` card padding minimum.
- Card grid: 1 column at 360px, 2 columns ≥ 720px, 3 columns ≥ 1024px.
- Tap targets: minimum `44px` height.

### 3.3 Motion language

- Entrance: `spring { stiffness: 340, damping: 28, mass: 0.9 }`, distance ≤ 14px, 0.35–0.5s.
- Live/looping: slow ease `3s` sine loops (pulse, shimmer); amplitude ≤ 6%.
- Drag/velocity: `useSpring({ stiffness: 210, damping: 26 })` for thumb/needle tracking.
- Exits: scale `0.96` + opacity to 0, 0.22s ease-out.
- **Reduced motion:** `useReducedMotion()` → replace all springs with instant target jumps,
  stop loops, keep static end-states. This is a hard requirement for every component.

### 3.4 Iconography

- `lucide-react` only; size `16 / 20 / 24`; stroke `1.75` for 20px and above, `2` for 16px.
- Icons inherit `currentColor`; tint with accent tokens, never with raw hex in markup.
