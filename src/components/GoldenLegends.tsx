"use client";

import Image from "next/image";
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  type AnimationPlaybackControls,
} from "motion/react";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { legends } from "@/data/site";

/** Continuous drift speed (px per second). */
const SPEED = 42;
/** Arrow / dot jumps: one even move. */
const JUMP = { duration: 0.9, ease: [0.65, 0, 0.35, 1] as const };
/** Three copies of the list → seamless infinite loop. */
const COPIES = 3;
const DRAG_CLICK_PX = 6;

type Slide = (typeof legends)[number] & { key: string; abs: number };

export function GoldenLegends() {
  const reduce = useReducedMotion();
  const count: number = legends.length;

  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const geo = useRef({ step: 0, center: 0 });
  /** Distance travelled along the loop, in px (wrapped to one set). */
  const offset = useMotionValue(0);
  const x = useMotionValue(0);
  const jumpRef = useRef<AnimationPlaybackControls | null>(null);
  const drag = useRef({ startX: 0, origin: 0, moved: 0 });

  const [logical, setLogical] = useState(0);
  const [ready, setReady] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [jumping, setJumping] = useState(false);
  const drifting = !reduce && ready && !dragging && !jumping; // keeps sliding on hover

  const slides = useMemo<Slide[]>(
    () =>
      Array.from({ length: COPIES }, (_, copy) =>
        legends.map((legend, i) => ({
          ...legend,
          key: `${copy}-${legend.id}`,
          abs: copy * count + i,
        })),
      ).flat(),
    [count],
  );

  /** offset → track x, wrapped so the middle copy is always in view. */
  const apply = useCallback(
    (o: number) => {
      const { step, center } = geo.current;
      if (!step) return;
      const loop = count * step;
      const w = ((o % loop) + loop) % loop;
      x.set(center - loop - w);
      const idx = ((Math.round(w / step) % count) + count) % count;
      setLogical((prev) => (prev === idx ? prev : idx));
    },
    [count, x],
  );

  useEffect(() => offset.on("change", apply), [offset, apply]);

  const measure = useCallback(() => {
    const vp = viewportRef.current;
    const card = trackRef.current?.firstElementChild as HTMLElement | null;
    if (!vp || !card) return;
    const gap = parseFloat(getComputedStyle(trackRef.current!).columnGap) || 0;
    const prevStep = geo.current.step;
    const nextStep = card.offsetWidth + gap;
    // Keep the same card in place across resizes.
    if (prevStep) offset.set((offset.get() / prevStep) * nextStep);
    geo.current = { step: nextStep, center: (vp.clientWidth - card.offsetWidth) / 2 };
    apply(offset.get());
    setReady(true);
  }, [apply, offset]);

  useLayoutEffect(() => {
    measure();
    const ro = new ResizeObserver(measure);
    if (viewportRef.current) ro.observe(viewportRef.current);
    return () => ro.disconnect();
  }, [measure]);

  // Infinite drift
  useEffect(() => {
    if (!drifting) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      offset.set(offset.get() + SPEED * dt);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [drifting, offset]);

  /** Glide to a card index (relative to the current one), then resume drifting. */
  const jumpBy = useCallback(
    (delta: number) => {
      const { step } = geo.current;
      if (!step) return;
      jumpRef.current?.stop();
      const target = (Math.round(offset.get() / step) + delta) * step;
      if (reduce) {
        offset.set(target);
        return;
      }
      setJumping(true);
      const c = animate(offset, target, JUMP);
      jumpRef.current = c;
      void c.then(() => {
        if (jumpRef.current === c) {
          jumpRef.current = null;
          setJumping(false);
        }
      });
    },
    [offset, reduce],
  );

  const goLogical = (i: number) => {
    let delta = i - logical;
    if (delta > count / 2) delta -= count;
    if (delta < -count / 2) delta += count;
    jumpBy(delta);
  };

  const onPointerDown = (e: React.PointerEvent) => {
    jumpRef.current?.stop();
    jumpRef.current = null;
    setJumping(false);
    drag.current = { startX: e.clientX, origin: offset.get(), moved: 0 };
    setDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const dx = e.clientX - drag.current.startX;
    drag.current.moved = Math.max(drag.current.moved, Math.abs(dx));
    offset.set(drag.current.origin - dx);
  };

  const onPointerUp = (e: React.PointerEvent) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
    e.currentTarget.releasePointerCapture(e.pointerId);
    setDragging(false); // drift resumes from wherever it was let go
  };

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") jumpBy(1);
    if (e.key === "ArrowLeft") jumpBy(-1);
  };

  return (
    <section
      aria-label="Golden era legends"
      aria-roledescription="carousel"
      className="gl-section relative overflow-hidden bg-bg py-16 md:py-24"
    >
      {/* Heading */}
      <div className="relative mx-auto mb-10 flex max-w-[1400px] flex-col items-center px-5 text-center md:mb-14 md:px-8">
        <motion.span
          aria-hidden
          className="mb-5 h-10 w-px bg-gradient-to-b from-transparent via-white/45 to-white/15"
          initial={reduce ? false : { scaleY: 0, opacity: 0 }}
          whileInView={{ scaleY: 1, opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
          style={{ transformOrigin: "top" }}
        />
        <p className="mb-3 text-[10px] font-light uppercase tracking-[0.34em] text-white/45">
          Golden era ·{" "}
          <span className="tabular-nums text-white/80">
            {String(logical + 1).padStart(2, "0")}
          </span>{" "}
          / {String(count).padStart(2, "0")}
        </p>
        <h2 className="intro-hurme text-[clamp(1.9rem,4.5vw,3.25rem)] font-bold leading-[1.05] tracking-tight text-white">
          Voices that <span className="text-white/45">still broadcast.</span>
        </h2>
      </div>

      {/* Carousel */}
      <div
        ref={viewportRef}
        className={`mask-fade-x relative touch-pan-y select-none outline-none ${
          dragging ? "cursor-grabbing" : "cursor-grab"
        }`}
        tabIndex={0}
        onKeyDown={onKey}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        style={{ opacity: ready ? 1 : 0, transition: "opacity .4s ease" }}
      >
        <motion.div
          ref={trackRef}
          className="flex gap-4 py-4 md:gap-6"
          style={{ x }}
        >
          {slides.map((slide) => {
            const li = slide.abs % count;
            const active = li === logical;
            const clone = slide.abs < count || slide.abs >= count * 2;
            return (
              <article
                key={slide.key}
                className="gl-card shrink-0"
                data-active={active}
                aria-hidden={clone || undefined}
                aria-roledescription="slide"
                aria-label={`${li + 1} of ${count}: ${slide.name}`}
                onClick={() => {
                  if (drag.current.moved > DRAG_CLICK_PX || active) return;
                  goLogical(li);
                }}
              >
                <div className="gl-frame">
                  <Image
                    src={slide.image}
                    alt={slide.name}
                    fill
                    draggable={false}
                    priority={slide.abs >= count && slide.abs < count + 3}
                    className="gl-photo object-cover object-top"
                    sizes="(max-width: 767px) 68vw, 320px"
                  />
                  <div className="gl-shade" aria-hidden />
                  <span className="gl-num" aria-hidden>
                    {String(li + 1).padStart(2, "0")}
                  </span>
                  <div className="gl-caption">
                    <h3 className="gl-name intro-hurme">{slide.name}</h3>
                    <p className="gl-amharic">{slide.amharic}</p>
                  </div>
                </div>
              </article>
            );
          })}
        </motion.div>
      </div>

      {/* Controls */}
      <div className="mx-auto mt-8 flex max-w-[1400px] items-center justify-between gap-6 px-5 md:mt-10 md:px-8">
        <div className="flex items-center gap-2" role="tablist" aria-label="Choose a legend">
          {legends.map((legend, i) => {
            const on = i === logical;
            return (
              <button
                key={legend.id}
                type="button"
                role="tab"
                aria-selected={on}
                aria-label={`Show ${legend.name}`}
                onClick={() => goLogical(i)}
                className={`h-[3px] rounded-full transition-all duration-500 ${
                  on ? "w-10 bg-white" : "w-3 bg-white/25 hover:bg-white/50"
                }`}
              />
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <span className="mr-3 hidden text-[10px] font-light uppercase tracking-[0.28em] text-white/35 sm:inline">
            Drag either way
          </span>
          <button
            type="button"
            aria-label="Previous legend"
            onClick={() => jumpBy(-1)}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 text-white transition hover:border-white/60 hover:bg-white/5"
          >
            <Arrow dir={-1} />
          </button>
          <button
            type="button"
            aria-label="Next legend"
            onClick={() => jumpBy(1)}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 text-white transition hover:border-white/60 hover:bg-white/5"
          >
            <Arrow dir={1} />
          </button>
        </div>
      </div>

      <style>{GL_CSS}</style>
    </section>
  );
}

function Arrow({ dir }: { dir: 1 | -1 }) {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden
      style={{ transform: dir < 0 ? "scaleX(-1)" : undefined }}
    >
      <path
        d="M2 8h11M9 4l4 4-4 4"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const GL_CSS = `
.gl-section {
  background:
    radial-gradient(ellipse 60% 55% at 50% 58%, rgba(255,255,255,.045), transparent 72%),
    var(--bg);
}

/* Every card: same size, same frame, same treatment */
.gl-card { width: min(68vw, 300px); }
@media (min-width: 768px) { .gl-card { width: clamp(240px, 21vw, 320px); } }

.gl-frame {
  position: relative; aspect-ratio: 3 / 4; overflow: hidden; border-radius: 3px;
  background: #0d0d0d;
  box-shadow: 0 0 0 1px rgba(255,255,255,.07);
  transform: scale(.92);
  filter: brightness(.45);
  transition:
    transform .8s cubic-bezier(.65,0,.35,1),
    filter .8s cubic-bezier(.65,0,.35,1),
    box-shadow .8s ease;
}
.gl-card[data-active="true"] .gl-frame {
  transform: scale(1);
  filter: brightness(1);
  box-shadow: 0 30px 60px -20px rgba(0,0,0,.85), 0 0 0 1px rgba(255,255,255,.14);
}
.gl-card:not([data-active="true"]):hover .gl-frame { filter: brightness(.65); }

/* One archival tone for all photos, whatever the source print */
.gl-photo { filter: grayscale(1) contrast(1.08) brightness(.95); }

.gl-shade {
  position: absolute; inset: 0; pointer-events: none;
  background:
    linear-gradient(180deg, rgba(0,0,0,.35) 0%, transparent 22%, transparent 52%, rgba(0,0,0,.9) 100%);
}

.gl-num {
  position: absolute; top: 14px; left: 16px;
  font-size: 11px; font-weight: 300; letter-spacing: .28em;
  color: rgba(255,255,255,.55); font-variant-numeric: tabular-nums;
}

.gl-caption { position: absolute; left: 18px; right: 18px; bottom: 18px; color: #fff; }
.gl-name { font-size: clamp(1rem, 1.3vw, 1.2rem); font-weight: 700; letter-spacing: -.01em; line-height: 1.15; }
.gl-amharic { margin-top: 4px; font-size: 13px; color: rgba(255,255,255,.5); }

@media (prefers-reduced-motion: reduce) {
  .gl-frame { transition: none; }
}
`;
