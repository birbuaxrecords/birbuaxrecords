"use client";

import Image from "next/image";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import { useEffect, useRef, useState } from "react";

const FADE_MS = 5500;

/** Exact user sequence: throne → comb → gather → gaze */
const stills = [
  {
    src: "/images/gondar/seq-01-throne.jpg",
    alt: "Royal court still from Gondar — figures in blue and crimson cloth",
  },
  {
    src: "/images/gondar/seq-02-comb.jpg",
    alt: "Two women in Gondar — hair dressed under royal cloth",
  },
  {
    src: "/images/gondar/seq-03-gather.jpg",
    alt: "Gathered court in Gondar — kinship seated in white cloth and color",
  },
  {
    src: "/images/gondar/seq-04-gaze.jpg",
    alt: "Portrait from Gondar — a gaze held toward the next note",
  },
] as const;

const words = ["Sit.", "Listen.", "Rule."] as const;

export function GondarCourt() {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const [index, setIndex] = useState(0);

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  // The frame opens from a narrow window to its full contained width as it
  // scrolls toward the middle of the viewport.
  const { scrollYProgress: openProgress } = useScroll({
    target: ref,
    offset: ["start end", "center center"],
  });
  const frameWidth = useSpring(
    useTransform(
      openProgress,
      [0, 1],
      reduce ? ["100%", "100%"] : ["72%", "100%"],
    ),
    { stiffness: 60, damping: 24 },
  );
  const imageY = useSpring(
    useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [-5, 5]),
    { stiffness: 40, damping: 28 },
  );

  const titleY = useSpring(
    useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [20, -14]),
    { stiffness: 40, damping: 26 },
  );
  const watermarkY = useSpring(
    useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [-12, 12]),
    { stiffness: 30, damping: 28 },
  );

  useEffect(() => {
    if (reduce) return;
    const el = ref.current;
    if (!el) return;

    let intervalId: number | null = null;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          if (intervalId == null) {
            setIndex(0);
            intervalId = window.setInterval(() => {
              setIndex((i) => (i + 1) % stills.length);
            }, FADE_MS);
          }
        } else if (intervalId != null) {
          window.clearInterval(intervalId);
          intervalId = null;
        }
      },
      { threshold: 0.35 },
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
      if (intervalId != null) window.clearInterval(intervalId);
    };
  }, [reduce]);

  return (
    <section
      ref={ref}
      aria-label="Gondar court stills"
      className="relative bg-bg px-5 py-12 md:px-8 md:py-20"
    >
      <motion.div
        style={{ width: frameWidth }}
        className="relative mx-auto aspect-[4/5] max-w-[1200px] overflow-hidden border border-white/10 bg-black sm:aspect-[16/10] md:aspect-[21/9]"
      >
        <motion.div className="absolute inset-[-6%]" style={{ y: imageY }}>
          {stills.map((still, i) => (
            <motion.div
              key={still.src}
              className="absolute inset-0"
              initial={false}
              animate={{ opacity: i === index ? 1 : 0 }}
              transition={
                reduce
                  ? { duration: 0 }
                  : { duration: 1.45, ease: [0.22, 1, 0.36, 1] }
              }
              aria-hidden={i !== index}
            >
              <Image
                src={still.src}
                alt={i === index ? still.alt : ""}
                fill
                priority={i === 0}
                quality={95}
                sizes="100vw"
                className="object-cover object-center"
                draggable={false}
              />
            </motion.div>
          ))}
        </motion.div>

        {/* Soft veil — image stays vivid, type stays readable */}
        <div
          className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-black/35"
          aria-hidden
        />
        <div className="scanlines opacity-[0.07]" aria-hidden />

        {/* Film corner ticks */}
        <div
          className="pointer-events-none absolute inset-4 z-20 md:inset-6"
          aria-hidden
        >
          <span className="absolute left-0 top-0 h-5 w-5 border-l border-t border-white/35 md:h-7 md:w-7" />
          <span className="absolute right-0 top-0 h-5 w-5 border-r border-t border-white/35 md:h-7 md:w-7" />
          <span className="absolute bottom-0 left-0 h-5 w-5 border-b border-l border-white/35 md:h-7 md:w-7" />
          <span className="absolute bottom-0 right-0 h-5 w-5 border-b border-r border-white/35 md:h-7 md:w-7" />
        </div>

        <motion.p
          aria-hidden
          style={{ y: watermarkY }}
          className="intro-hurme pointer-events-none absolute left-1/2 top-[38%] z-[1] -translate-x-1/2 -translate-y-1/2 select-none text-[clamp(3.5rem,13vw,10rem)] font-bold tracking-tighter text-white/[0.07]"
          initial={reduce ? false : { opacity: 0, scale: 1.08 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{ duration: 1.35, ease: [0.16, 1, 0.3, 1] }}
        >
          GONDAR
        </motion.p>

        <div className="relative z-10 mx-auto flex h-full max-w-[1100px] flex-col items-center justify-center px-5 text-center md:px-8">
          <motion.div
            style={{ y: titleY }}
            className="flex w-full flex-col items-center"
          >
            <motion.span
              aria-hidden
              className="mb-8 h-12 w-px bg-gradient-to-b from-transparent via-white/55 to-white/20 md:mb-10 md:h-16"
              initial={reduce ? false : { scaleY: 0, opacity: 0 }}
              whileInView={{ scaleY: 1, opacity: 1 }}
              viewport={{ once: true, amount: 0.5 }}
              transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
              style={{ transformOrigin: "top" }}
            />

            <motion.p
              className="mb-5 text-[10px] uppercase tracking-[0.36em] text-white/75"
              initial={reduce ? false : { opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.5 }}
              transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            >
              SewMehon Films
            </motion.p>

            <h2 className="intro-hurme text-[clamp(2.25rem,5vw,4rem)] font-bold leading-[1.05] tracking-tight">
              {words.map((word, i) => (
                <motion.span
                  key={`${word}-${i}`}
                  className={`mr-[0.35em] inline-block last:mr-0 ${
                    i === 1 ? "text-white/55" : "text-white"
                  }`}
                  initial={reduce ? false : { opacity: 0, y: 22 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.5 }}
                  transition={{
                    duration: 0.65,
                    delay: 0.12 + i * 0.1,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                >
                  {word}
                </motion.span>
              ))}
            </h2>

            <motion.p
              className="mt-6 max-w-sm text-sm leading-relaxed text-white/65 md:mt-7 md:text-base"
              initial={reduce ? false : { opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{
                duration: 0.7,
                delay: 0.45,
                ease: [0.16, 1, 0.3, 1],
              }}
            >
              A room made for music to arrive.
            </motion.p>

            <motion.div
              className="mt-10 flex w-full max-w-xs items-center gap-3 md:mt-12"
              initial={reduce ? false : { opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7, delay: 0.7 }}
              aria-hidden
            >
              <span className="h-px flex-1 bg-gradient-to-r from-transparent to-white/30" />
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400/90 shadow-[0_0_14px_rgba(251,191,36,0.55)]" />
              <span className="h-px flex-1 bg-gradient-to-l from-transparent to-white/30" />
            </motion.div>

            <div
              className="mt-5 flex items-center gap-2"
              aria-label={`Still ${index + 1} of ${stills.length}`}
            >
              {stills.map((still, i) => (
                <button
                  key={still.src}
                  type="button"
                  aria-label={`Show still ${i + 1}`}
                  onClick={() => setIndex(i)}
                  className={`h-1.5 w-1.5 rounded-full transition ${
                    i === index ? "bg-white" : "bg-white/30 hover:bg-white/55"
                  }`}
                />
              ))}
            </div>
          </motion.div>
        </div>
      </motion.div>
    </section>
  );
}
