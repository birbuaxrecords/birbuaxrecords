"use client";

import { motion, useReducedMotion } from "motion/react";

const words = [
  ["These", false],
  ["legends", true],
  ["taught", false],
  ["Ethiopia", true],
  ["how", false],
  ["to", false],
  ["sing", true],
  ["to", false],
  ["the", false],
  ["world", true],
  ["—", false],
  ["and", false],
  ["the", false],
  ["signal", true],
  ["never", false],
  ["went", false],
  ["quiet.", true],
] as const;

export function SignalManifesto() {
  const reduce = useReducedMotion();

  return (
    <section
      aria-label="Signal manifesto"
      className="relative overflow-hidden bg-bg px-5 pb-10 pt-10 md:px-8 md:pb-14 md:pt-14"
    >
      <div
        className="pointer-events-none absolute left-1/2 top-1/2 h-[min(70vw,520px)] w-[min(70vw,520px)] -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{
          background:
            "radial-gradient(circle, rgba(255,255,255,0.07) 0%, transparent 68%)",
        }}
        aria-hidden
      />
      <div className="scanlines opacity-[0.08]" aria-hidden />

      <motion.p
        aria-hidden
        className="intro-hurme pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 select-none text-[clamp(4rem,16vw,12rem)] font-bold tracking-tighter text-white/[0.03]"
        initial={reduce ? false : { opacity: 0, scale: 1.08 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={{ once: true, amount: 0.4 }}
        transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
      >
        SIGNAL
      </motion.p>

      <div className="relative z-10 mx-auto flex max-w-[1100px] flex-col items-center text-center">
        <motion.span
          aria-hidden
          className="mb-6 h-8 w-px bg-gradient-to-b from-transparent via-white/50 to-white/20 md:mb-8 md:h-12"
          initial={reduce ? false : { scaleY: 0, opacity: 0 }}
          whileInView={{ scaleY: 1, opacity: 1 }}
          viewport={{ once: true, amount: 0.5 }}
          transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
          style={{ transformOrigin: "top" }}
        />

        <h2 className="intro-hurme text-[clamp(2.25rem,6.5vw,4.75rem)] font-bold leading-[1.15] tracking-tight">
          {words.map(([word, hot], i) => (
            <motion.span
              key={`${word}-${i}`}
              className={`mr-[0.28em] inline-block last:mr-0 ${
                hot ? "text-white" : "text-white/55"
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
          ))}
        </h2>

        <motion.div
          className="mt-8 flex w-full max-w-xs items-center gap-3 md:mt-10"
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
