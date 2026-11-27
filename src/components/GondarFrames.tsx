"use client";

import Image from "next/image";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import { useRef } from "react";

const frames = [
  {
    id: "gaze",
    src: "/images/gondar/gaze.jpg",
    title: "Eyes on the next note",
    line: "Hope held in a glance — the future already listening.",
    span: "md:col-span-5 md:row-span-2",
    aspect: "aspect-[4/5] md:aspect-auto md:h-full md:min-h-[560px]",
  },
  {
    id: "bond",
    src: "/images/gondar/bond.jpg",
    title: "Two voices, one room",
    line: "Intimacy under royal cloth — sound made for closeness.",
    span: "md:col-span-7",
    aspect: "aspect-[16/10]",
  },
  {
    id: "hands",
    src: "/images/gondar/hands.jpg",
    title: "Hands that remember",
    line: "Tradition passed strand by strand — craft before the chorus.",
    span: "md:col-span-7",
    aspect: "aspect-[16/10]",
  },
] as const;

export function GondarFrames() {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLElement>(null);

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  const drift = useSpring(
    useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [24, -24]),
    { stiffness: 40, damping: 26 },
  );

  return (
    <section
      ref={ref}
      aria-label="Gondar film frames"
      className="relative overflow-hidden bg-bg py-20 md:py-28"
    >
      <div className="mx-auto max-w-[1400px] px-5 md:px-8">
        <div className="mb-12 flex flex-col gap-6 md:mb-16 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <motion.p
              className="mb-3 text-[10px] uppercase tracking-[0.3em] text-ink-muted"
              initial={reduce ? false : { opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
            >
              SewMehon Films · Gondar
            </motion.p>
            <motion.h2
              className="intro-hurme text-[clamp(2.4rem,6vw,4.75rem)] font-bold leading-[0.95] tracking-tight text-white"
              style={{ y: drift }}
              initial={reduce ? false : { opacity: 0 }}
              whileInView={{ opacity: 1 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
            >
              Where the story
              <span className="mt-1 block text-white/50">still gathers.</span>
            </motion.h2>
          </div>
          <motion.p
            className="max-w-sm text-sm leading-relaxed text-ink-muted md:text-right"
            initial={reduce ? false : { opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7, delay: 0.15 }}
          >
            Frames from the Gondar world we film — cloth, kinship, and quiet
            fire before the music rises.
          </motion.p>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-12 md:gap-4">
          {frames.map((frame, i) => (
            <motion.article
              key={frame.id}
              className={`group relative overflow-hidden bg-bg-elevated ${frame.span} ${frame.aspect}`}
              initial={reduce ? false : { opacity: 0, y: 28 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{
                duration: 0.8,
                delay: i * 0.08,
                ease: [0.16, 1, 0.3, 1],
              }}
            >
              <Image
                src={frame.src}
                alt={frame.title}
                fill
                className="object-cover grayscale contrast-[1.08] transition duration-[900ms] ease-out group-hover:scale-[1.04] group-hover:grayscale-[0.35]"
                sizes="(max-width: 768px) 100vw, 70vw"
              />
              <div
                className="absolute inset-0 bg-gradient-to-t from-black via-black/25 to-transparent opacity-90"
                aria-hidden
              />
              <div className="absolute inset-x-0 bottom-0 p-5 md:p-7">
                <p className="text-[10px] uppercase tracking-[0.26em] text-amber-400/80">
                  {String(i + 1).padStart(2, "0")}
                </p>
                <h3 className="intro-hurme mt-2 text-xl font-bold tracking-tight text-white md:text-2xl">
                  {frame.title}
                </h3>
                <p className="mt-2 max-w-md text-sm leading-relaxed text-white/65">
                  {frame.line}
                </p>
              </div>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
