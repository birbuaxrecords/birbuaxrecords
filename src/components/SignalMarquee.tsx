"use client";

import Image from "next/image";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import { useRef, type ReactNode } from "react";

type SignalMarqueeProps = {
  /** Small spaced label above the title. Defaults to none. */
  eyebrow?: ReactNode;
  /** Title under the mic. Defaults to the home page line. */
  heading?: ReactNode;
  /** Line under the title. */
  caption?: ReactNode;
  ariaLabel?: string;
  /** Use "h1" when this section opens the page. */
  headingLevel?: "h1" | "h2";
};

export function SignalMarquee({
  eyebrow,
  heading,
  caption = "Archives restored · New voices on the same wire",
  ariaLabel = "Reviving the golden era of Ethiopian sound",
  headingLevel = "h2",
}: SignalMarqueeProps = {}) {
  const reduce = useReducedMotion();
  const Heading = headingLevel === "h1" ? motion.h1 : motion.h2;
  const ref = useRef<HTMLElement>(null);

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  const micY = useSpring(
    useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [-16, 20]),
    { stiffness: 40, damping: 22, mass: 0.85 },
  );
  const micSwing = useSpring(
    useTransform(scrollYProgress, [0, 0.5, 1], reduce ? [0, 0, 0] : [3, 0, -3]),
    { stiffness: 40, damping: 22 },
  );

  return (
    <section
      ref={ref}
      aria-label={ariaLabel}
      className="relative overflow-hidden bg-bg px-5 py-28 md:px-8 md:py-40"
    >
      {/* Soft center light */}
      <div
        className="pointer-events-none absolute left-1/2 top-[30%] h-[min(70vw,560px)] w-[min(70vw,560px)] -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{
          background:
            "radial-gradient(circle, rgba(255,255,255,0.1) 0%, rgba(255,255,255,0.03) 40%, transparent 70%)",
        }}
        aria-hidden
      />

      {/* Ceiling cable */}
      <div
        className="pointer-events-none absolute left-1/2 top-0 h-[22%] w-px -translate-x-1/2 bg-gradient-to-b from-transparent via-white/30 to-white/15 md:h-[26%]"
        aria-hidden
      />

      <div className="relative mx-auto flex max-w-[900px] flex-col items-center text-center">
        <motion.div
          className="relative z-20 -mb-16 h-[200px] w-[130px] origin-top md:-mb-24 md:h-[280px] md:w-[180px]"
          style={{ y: micY, rotate: micSwing }}
        >
          {/* Quiet ripples */}
          <div
            className="pointer-events-none absolute left-1/2 top-[62%] -z-10 -translate-x-1/2 -translate-y-1/2"
            aria-hidden
          >
            {[0, 1, 2].map((n) => (
              <span
                key={n}
                className="absolute left-1/2 top-1/2 rounded-full border border-white/[0.12]"
                style={{
                  width: `${5 + n * 4.5}rem`,
                  height: `${5 + n * 4.5}rem`,
                  marginLeft: `${-(5 + n * 4.5) / 2}rem`,
                  marginTop: `${-(5 + n * 4.5) / 2}rem`,
                  animation: reduce
                    ? undefined
                    : `golden-ring ${4 + n * 0.7}s ease-out infinite`,
                  animationDelay: `${n * 0.7}s`,
                }}
              />
            ))}
          </div>

          <Image
            src="/images/mic-new.png"
            alt="Vintage studio microphone"
            fill
            className="object-contain object-top mix-blend-multiply contrast-125"
            sizes="180px"
          />
        </motion.div>

        {eyebrow ? (
          <motion.p
            className="relative z-10 mb-4 text-[10px] font-light uppercase tracking-[0.34em] text-white/45"
            initial={reduce ? false : { opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7 }}
          >
            {eyebrow}
          </motion.p>
        ) : null}

        <Heading
          className={`relative z-10 font-extrabold leading-[0.98] tracking-tighter ${
            heading
              ? "intro-hurme text-[clamp(2.25rem,6vw,4.25rem)] font-bold tracking-tight"
              : "text-[clamp(2rem,6.2vw,4.5rem)]"
          }`}
          initial={reduce ? false : { opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.45 }}
          transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
        >
          {heading ?? (
            <>
              <span className="block text-white/50">Reviving the</span>
              <span className="mt-1 block text-white">Golden Era</span>
              <span className="mt-1 block text-white">of Ethiopian Sound</span>
            </>
          )}
        </Heading>

        <motion.p
          className="relative z-10 mt-8 text-[10px] uppercase tracking-[0.3em] text-ink-muted md:mt-10"
          initial={reduce ? false : { opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7, delay: 0.15 }}
        >
          {caption}
        </motion.p>
      </div>
    </section>
  );
}
