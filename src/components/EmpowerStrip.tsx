"use client";

import { motion, useReducedMotion } from "motion/react";

const words = [
  "We",
  "empower",
  "Artists",
  "to",
  "reach",
  "a",
  "global",
  "audience,",
  "transforming",
  "their",
  "passion",
  "into",
  "a",
  "thriving",
  "career.",
] as const;

const emphasis = new Set(["Artists", "global", "passion", "career."]);

export function EmpowerStrip() {
  const reduce = useReducedMotion();

  return (
    <section
      aria-label="Artist empowerment"
      className="relative overflow-hidden bg-bg px-5 pb-28 pt-12 md:px-8 md:pb-44 md:pt-16"
    >
      {/* Soft stage light */}
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 h-[min(70vw,520px)] w-[min(70vw,520px)] -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{
          background:
            "radial-gradient(circle, rgba(255,255,255,0.07) 0%, transparent 68%)",
        }}
        aria-hidden
      />
      <div className="scanlines opacity-[0.08]" aria-hidden />

      {/* Faint watermark */}
      <motion.p
        aria-hidden
        className="intro-hurme pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 select-none text-[clamp(4rem,16vw,12rem)] font-bold tracking-tighter text-white/[0.03]"
        initial={reduce ? false : { opacity: 0, scale: 1.08 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={{ once: true, amount: 0.4 }}
        transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
      >
        REACH
      </motion.p>

      <div className="relative z-10 mx-auto flex max-w-[1100px] flex-col items-center text-center">
        <motion.span
          aria-hidden
          className="mb-10 h-14 w-px bg-gradient-to-b from-transparent via-white/50 to-white/20 md:mb-14 md:h-20"
          initial={reduce ? false : { scaleY: 0, opacity: 0 }}
          whileInView={{ scaleY: 1, opacity: 1 }}
          viewport={{ once: true, amount: 0.5 }}
          transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
          style={{ transformOrigin: "top" }}
        />

        <h2 className="intro-hurme text-[clamp(2.25rem,6.5vw,4.75rem)] font-bold leading-[1.15] tracking-tight">
          {words
            .map((word, i) => (
              <motion.span
                key={`${word}-${i}`}
                className={`inline-block ${
                  emphasis.has(word) ? "text-white" : "text-white/55"
                }`}
                initial={reduce ? false : { opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.5 }}
                transition={{
                  duration: 0.55,
                  delay: 0.12 + i * 0.045,
                  ease: [0.16, 1, 0.3, 1],
                }}
              >
                {word}
              </motion.span>
            ))
            .flatMap((el, i) => (i === 0 ? [el] : [" ", el]))}
        </h2>

        <motion.div
          className="mt-12 flex w-full max-w-xs items-center gap-3 md:mt-14"
          initial={reduce ? false : { opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7, delay: 0.85 }}
          aria-hidden
        >
          <span className="h-px flex-1 bg-gradient-to-r from-transparent to-white/25" />
          <span className="h-1 w-1 rounded-full bg-amber-400/80" />
          <span className="h-px flex-1 bg-gradient-to-l from-transparent to-white/25" />
        </motion.div>
      </div>
    </section>
  );
}
