"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Layers,
  MoveHorizontal,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import Image from "next/image";
import {
  useCallback,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { useClinicStore } from "@/components/ClinicStoreProvider";
import { useTheme } from "@/components/ThemeProvider";
import { EASE, INSTANT, SPRING, clamp } from "@/lib/motion";

/** Props for the interactive Before/After Smile Gallery comparison slider. */
export interface SmileGallerySliderProps {
  /** Starting split percentage between 0 and 100 (defaults to 50). */
  initialPosition?: number;
}

/**
 * Interactive, accessible Before/After Smile Gallery comparison slider for `/`.
 * Supports mouse & mobile touch drag (`touch-action: pan-y` prevents scroll
 * conflicts), keyboard Arrow Left/Right control (`role="slider"`), GPU-only
 * `clip-path` and `transform` positioning, Dark/Light glass styling, and
 * 360px-safe case switching. Hidden automatically when disabled or empty.
 */
export function SmileGallerySlider({
  initialPosition = 50,
}: SmileGallerySliderProps) {
  const { smileGalleryEnabled, smileCases } = useClinicStore();
  const { isLight } = useTheme();
  const reduced = useReducedMotion() === true;

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [position, setPosition] = useState<number>(() =>
    clamp(initialPosition, 0, 100),
  );
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef<boolean>(false);

  const activeIndex = useMemo(() => {
    if (smileCases.length === 0) return 0;
    if (!selectedId) return 0;
    const found = smileCases.findIndex((item) => item.id === selectedId);
    return found >= 0 ? found : 0;
  }, [smileCases, selectedId]);

  const activeCase = smileCases[activeIndex] ?? null;

  const updateFromClientX = useCallback((clientX: number) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return;
    const next = clamp(((clientX - rect.left) / rect.width) * 100, 0, 100);
    setPosition(next);
  }, []);

  const handlePointerDown = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (event.button !== 0 && event.pointerType === "mouse") return;
      draggingRef.current = true;
      setIsDragging(true);
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // Ignore if pointer capture is unsupported by the environment.
      }
      updateFromClientX(event.clientX);
    },
    [updateFromClientX],
  );

  const handlePointerMove = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      if (!draggingRef.current) return;
      updateFromClientX(event.clientX);
    },
    [updateFromClientX],
  );

  const endDrag = useCallback((event: ReactPointerEvent<HTMLDivElement>) => {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    setIsDragging(false);
    try {
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    } catch {
      // Ignore release errors when pointer already left.
    }
  }, []);

  const handleSliderKeyDown = useCallback(
    (event: ReactKeyboardEvent<HTMLDivElement>) => {
      const step = event.shiftKey ? 1 : 5;
      let next: number | null = null;
      if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
        next = clamp(position - step, 0, 100);
      } else if (event.key === "ArrowRight" || event.key === "ArrowUp") {
        next = clamp(position + step, 0, 100);
      } else if (event.key === "PageDown") {
        next = clamp(position - 10, 0, 100);
      } else if (event.key === "PageUp") {
        next = clamp(position + 10, 0, 100);
      } else if (event.key === "Home") {
        next = 0;
      } else if (event.key === "End") {
        next = 100;
      }
      if (next !== null) {
        event.preventDefault();
        setPosition(next);
      }
    },
    [position],
  );

  const selectCaseAt = useCallback(
    (index: number) => {
      if (smileCases.length === 0) return;
      const wrapped = (index + smileCases.length) % smileCases.length;
      setSelectedId(smileCases[wrapped].id);
      setPosition(50);
    },
    [smileCases],
  );

  if (!smileGalleryEnabled || !activeCase) {
    return null;
  }

  const roundedPos = Math.round(position);
  const cardTransition = reduced ? INSTANT : SPRING.entrance;
  const swapTransition = reduced ? INSTANT : { duration: 0.22, ease: EASE };
  const emeraldTextHex = isLight ? "#047857" : "#6EE7B7";
  const amberTextHex = isLight ? "#B45309" : "#FCD34D";

  return (
    <section
      id="smile-gallery"
      aria-labelledby="heading-smile-gallery"
      className="scroll-mt-32 xl:scroll-mt-24"
    >
      <motion.div
        initial={reduced ? false : { opacity: 1, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: "some" }}
        transition={cardTransition}
        className="glass-1 relative flex flex-col gap-5 overflow-hidden rounded-[22px] p-4 sm:gap-6 sm:p-6 xl:p-7"
      >
        {/* Subtle ambient corner glow matching SpatialHero & CostEmiSimulator */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-16 -top-16 h-52 w-52 rounded-full blur-3xl"
          style={{
            background: isLight
              ? "rgba(14, 165, 233, 0.14)"
              : "rgba(56, 189, 248, 0.15)",
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 -right-16 h-52 w-52 rounded-full blur-3xl"
          style={{
            background: isLight
              ? "rgba(16, 185, 129, 0.12)"
              : "rgba(16, 185, 129, 0.14)",
          }}
        />

        {/* Section Header + Pagination Controls */}
        <div className="relative z-10 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-3">
            <div
              className="inline-flex w-fit max-w-full items-center gap-2 rounded-2xl px-3.5 py-1.5 sm:rounded-full"
              style={{
                background: isLight
                  ? "linear-gradient(135deg, rgba(224,242,254,0.85) 0%, rgba(209,250,229,0.82) 100%)"
                  : "linear-gradient(135deg, rgba(14,165,233,0.16) 0%, rgba(16,185,129,0.15) 100%)",
                boxShadow: "inset 0 1px 0 rgba(255,255,255,0.45)",
              }}
            >
              <Layers
                size={14}
                strokeWidth={2.2}
                className="shrink-0"
                style={{ color: "var(--accent-primary)" }}
                aria-hidden="true"
              />
              <span
                className="font-mono text-[10px] font-semibold uppercase tracking-[0.06em] sm:text-[11px] sm:tracking-[0.09em]"
                style={{ color: "var(--text-primary)" }}
              >
                Before &amp; After Smile Gallery
              </span>
            </div>

            <div className="flex flex-col gap-1.5">
              <h2
                id="heading-smile-gallery"
                className="text-[24px] font-bold leading-[1.15] tracking-[-0.025em] sm:text-[32px] xl:text-[36px]"
                style={{ color: "var(--text-primary)" }}
              >
                Visible Clinical{" "}
                <span className="text-gradient-brand">Transformations.</span>
              </h2>
              <p
                className="max-w-[60ch] text-sm leading-relaxed sm:text-[15px]"
                style={{ color: "var(--text-secondary)" }}
              >
                Drag the divider left or right — or use arrow keys — to inspect
                each treatment outcome side by side.
              </p>
            </div>
          </div>

          {smileCases.length > 1 ? (
            <div className="flex shrink-0 items-center gap-2">
              <span
                className="rounded-full px-3 py-1.5 font-mono text-[11px] font-bold tabular-nums"
                style={{
                  backgroundColor: "var(--surface-inset-bg)",
                  color: "var(--text-secondary)",
                }}
              >
                Case {activeIndex + 1} / {smileCases.length}
              </span>
              <button
                type="button"
                aria-label="View previous smile case"
                onClick={() => selectCaseAt(activeIndex - 1)}
                className="spatial-focus inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors hover:bg-[var(--surface-hover)]"
                style={{
                  backgroundColor: "var(--pill-track-bg)",
                  borderTop: "1px solid var(--pill-track-spec)",
                  color: "var(--text-primary)",
                }}
              >
                <ChevronLeft size={18} strokeWidth={2.2} aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="View next smile case"
                onClick={() => selectCaseAt(activeIndex + 1)}
                className="spatial-focus inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors hover:bg-[var(--surface-hover)]"
                style={{
                  backgroundColor: "var(--pill-track-bg)",
                  borderTop: "1px solid var(--pill-track-spec)",
                  color: "var(--text-primary)",
                }}
              >
                <ChevronRight size={18} strokeWidth={2.2} aria-hidden="true" />
              </button>
            </div>
          ) : null}
        </div>

        {/* Main Interactive Comparison Stage */}
        <div className="relative z-10 grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-center lg:gap-6">
          <div className="lg:col-span-8">
            <div
              ref={stageRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
              className={`spatial-stage relative aspect-[16/10] w-full select-none overflow-hidden rounded-[20px] ${
                isDragging ? "cursor-grabbing" : "cursor-ew-resize"
              }`}
              style={{ touchAction: "pan-y" }}
            >
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={activeCase.id}
                  initial={reduced ? false : { opacity: 0.45 }}
                  animate={{ opacity: 1 }}
                  exit={reduced ? undefined : { opacity: 0.45 }}
                  transition={swapTransition}
                  className="absolute inset-0"
                >
                  {/* Base Layer: After Image (full frame) */}
                  <Image
                    src={activeCase.afterImage}
                    alt={`${activeCase.title} — After treatment`}
                    fill
                    unoptimized
                    sizes="(max-width: 1024px) 100vw, 66vw"
                    draggable={false}
                    className="pointer-events-none object-cover"
                  />

                  {/* Clipped Overlay Layer: Before Image (GPU clip-path, zero layout thrash) */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 will-change-[clip-path]"
                    style={{
                      clipPath: `inset(0 ${100 - position}% 0 0)`,
                    }}
                  >
                    <Image
                      src={activeCase.beforeImage}
                      alt=""
                      fill
                      unoptimized
                      sizes="(max-width: 1024px) 100vw, 66vw"
                      draggable={false}
                      className="pointer-events-none object-cover"
                    />
                  </div>
                </motion.div>
              </AnimatePresence>

              {/* Corner Before / After Pill Overlays */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-3 z-20 inline-flex items-center rounded-full px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.09em] text-white backdrop-blur-md sm:text-[11px]"
                style={{
                  backgroundColor: "rgba(15, 23, 42, 0.72)",
                  boxShadow: "inset 0 1px 0 rgba(255,255,255,0.22)",
                }}
              >
                Before
              </span>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute right-3 top-3 z-20 inline-flex items-center rounded-full px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.09em] text-white backdrop-blur-md sm:text-[11px]"
                style={{
                  background: "linear-gradient(135deg, rgba(16,185,129,0.88) 0%, rgba(14,165,233,0.88) 100%)",
                  boxShadow: "inset 0 1px 0 rgba(255,255,255,0.28)",
                }}
              >
                After
              </span>

              {/* Sample Clinical Preview Badge when isDemoCase is true */}
              {activeCase.isDemoCase ? (
                <span
                  className="pointer-events-none absolute bottom-3 left-3 z-20 inline-flex max-w-[calc(100%-1.5rem)] items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.06em] backdrop-blur-md"
                  style={{
                    backgroundColor: "rgba(15, 23, 42, 0.74)",
                    color: "#FCD34D",
                    boxShadow: "inset 0 1px 0 rgba(252,211,77,0.25)",
                  }}
                >
                  <Sparkles size={11} strokeWidth={2.2} className="shrink-0" aria-hidden="true" />
                  <span className="truncate">Sample Clinical Preview</span>
                </span>
              ) : null}

              {/* GPU-Transformed Divider Line & Accessible Keyboard Slider Handle */}
              <div
                className="pointer-events-none absolute inset-0 z-20 will-change-transform"
                style={{
                  transform: `translate3d(${position}%, 0, 0)`,
                }}
              >
                <div
                  aria-hidden="true"
                  className="absolute bottom-0 left-0 top-0 w-[2px] -translate-x-1/2"
                  style={{
                    background:
                      "linear-gradient(180deg, rgba(255,255,255,0.95) 0%, rgba(56,189,248,0.95) 50%, rgba(255,255,255,0.95) 100%)",
                    boxShadow: "0 0 14px rgba(56, 189, 248, 0.7)",
                  }}
                />
                <div
                  role="slider"
                  tabIndex={0}
                  aria-label={`Compare before and after for ${activeCase.title}`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={roundedPos}
                  aria-valuetext={`${roundedPos}% before image revealed, ${100 - roundedPos}% after image revealed`}
                  onKeyDown={handleSliderKeyDown}
                  className="spatial-focus pointer-events-auto absolute left-0 top-1/2 flex h-11 w-11 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize items-center justify-center rounded-full text-white"
                  style={{
                    background: "var(--grad-brand)",
                    boxShadow:
                      "0 8px 24px -4px rgba(14, 165, 233, 0.65), 0 0 0 2px rgba(255,255,255,0.9)",
                  }}
                >
                  <MoveHorizontal size={18} strokeWidth={2.4} aria-hidden="true" />
                </div>
              </div>
            </div>
          </div>

          {/* Active Case Clinical Context Panel */}
          <div className="flex min-w-0 flex-col justify-between gap-4 rounded-[20px] p-4 sm:p-5 lg:col-span-4"
            style={{
              backgroundColor: "var(--surface-inset-bg)",
              borderTop: "1px solid var(--surface-hairline)",
              boxShadow: "var(--surface-inset-shadow)",
            }}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={`meta-${activeCase.id}`}
                initial={reduced ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? undefined : { opacity: 0, y: -4 }}
                transition={swapTransition}
                className="flex flex-col gap-3"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="inline-flex items-center rounded-full px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.07em]"
                    style={{
                      backgroundColor: "var(--cat-imp-bg)",
                      color: "var(--cat-imp-text)",
                    }}
                  >
                    {activeCase.treatmentCategory}
                  </span>
                  <span
                    className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[10px] font-bold tabular-nums"
                    style={{
                      backgroundColor: "var(--cat-diag-bg)",
                      color: "var(--cat-diag-text)",
                    }}
                  >
                    <Clock size={11} strokeWidth={2.3} aria-hidden="true" />
                    <span>{activeCase.durationLabel}</span>
                  </span>
                </div>

                <h3
                  className="text-[19px] font-bold leading-snug tracking-[-0.015em] sm:text-[21px]"
                  style={{ color: "var(--text-primary)" }}
                >
                  {activeCase.title}
                </h3>

                <p
                  className="text-xs leading-relaxed sm:text-[13.5px]"
                  style={{ color: "var(--text-secondary)" }}
                >
                  {activeCase.clinicalNote ||
                    "Clinical comparison documented in-clinic for treatment planning review."}
                </p>

                {activeCase.isDemoCase ? (
                  <p
                    className="inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.05em]"
                    style={{
                      backgroundColor: isLight
                        ? "rgba(245, 158, 11, 0.14)"
                        : "rgba(245, 158, 11, 0.18)",
                      color: amberTextHex,
                    }}
                  >
                    <Sparkles size={11} strokeWidth={2.2} aria-hidden="true" />
                    <span>Demo Case — Replace in Admin</span>
                  </p>
                ) : (
                  <p
                    className="inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.05em]"
                    style={{
                      backgroundColor: "var(--cat-rest-bg)",
                      color: emeraldTextHex,
                    }}
                  >
                    <ShieldCheck size={11} strokeWidth={2.2} aria-hidden="true" />
                    <span>Verified Studio Case</span>
                  </p>
                )}
              </motion.div>
            </AnimatePresence>

            {/* Quick split readout + hint */}
            <div
              className="flex items-center justify-between gap-2 border-t pt-3 font-mono text-[11px] tabular-nums"
              style={{
                borderColor: "var(--surface-hairline)",
                color: "var(--text-tertiary)",
              }}
            >
              <span>Before {roundedPos}%</span>
              <span
                className="font-semibold"
                style={{ color: "var(--accent-primary)" }}
              >
                Drag or Arrows
              </span>
              <span>After {100 - roundedPos}%</span>
            </div>
          </div>
        </div>

        {/* Responsive Case Selector Cards (360px single-col -> desktop grid) */}
        {smileCases.length > 1 ? (
          <div
            role="tablist"
            aria-label="Browse Before and After Smile Gallery cases"
            className="relative z-10 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3"
          >
            {smileCases.map((item, index) => {
              const isSelected = index === activeIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => selectCaseAt(index)}
                  className="spatial-focus relative flex min-h-14 min-w-0 cursor-pointer items-center gap-3 overflow-hidden rounded-[16px] p-2.5 text-left transition-colors"
                  style={{
                    backgroundColor: "var(--surface-inset-bg)",
                    borderTop: "1px solid var(--surface-hairline)",
                  }}
                >
                  {isSelected ? (
                    <motion.span
                      layoutId="smile-case-selector-active"
                      transition={reduced ? INSTANT : SPRING.entrance}
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 rounded-[16px]"
                      style={{
                        background: isLight
                          ? "linear-gradient(135deg, rgba(14,165,233,0.12) 0%, rgba(16,185,129,0.12) 100%)"
                          : "linear-gradient(135deg, rgba(14,165,233,0.2) 0%, rgba(16,185,129,0.18) 100%)",
                        boxShadow:
                          "0 8px 20px -10px rgba(14,165,233,0.38), inset 0 1px 0 rgba(56,189,248,0.4)",
                      }}
                    />
                  ) : null}

                  {/* Split mini thumbnail */}
                  <div className="relative z-10 grid h-12 w-[72px] shrink-0 grid-cols-2 overflow-hidden rounded-[10px]">
                    <div className="relative h-full w-full">
                      <Image
                        src={item.beforeImage}
                        alt=""
                        fill
                        unoptimized
                        sizes="36px"
                        className="object-cover"
                      />
                    </div>
                    <div className="relative h-full w-full">
                      <Image
                        src={item.afterImage}
                        alt=""
                        fill
                        unoptimized
                        sizes="36px"
                        className="object-cover"
                      />
                    </div>
                  </div>

                  <div className="relative z-10 min-w-0 flex-1">
                    <p
                      className="truncate text-[13px] font-bold leading-snug"
                      style={{ color: "var(--text-primary)" }}
                    >
                      {item.title}
                    </p>
                    <p
                      className="mt-0.5 truncate font-mono text-[10px] font-semibold"
                      style={{
                        color: isSelected
                          ? "var(--accent-primary)"
                          : "var(--text-tertiary)",
                      }}
                    >
                      {item.treatmentCategory} &bull; {item.durationLabel}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        ) : null}
      </motion.div>
    </section>
  );
}
