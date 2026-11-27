"use client";

import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import { useRef } from "react";

const lines = ["One step.", "A lifetime", "of sound."] as const;
const BOOT_SRC = "/images/one-step-boot.jpg";

export function OneStep() {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLElement>(null);

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  const imageY = useSpring(
    useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [-12, 12]),
    { stiffness: 40, damping: 28 },
  );

  return (
    <section
      ref={ref}
      aria-label="One step. A lifetime of sound."
      className="relative my-28 min-h-[54vh] overflow-hidden bg-black md:my-44 md:min-h-[60vh]"
    >
      <motion.div className="absolute inset-[-3%]" style={{ y: imageY }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={BOOT_SRC}
          alt="Close-up of a worn leather boot in warm stage light"
          className="absolute inset-0 h-full w-full object-cover object-[80%_58%]"
          draggable={false}
        />
      </motion.div>

      <div
        className="absolute inset-0 bg-gradient-to-r from-black from-[10%] via-black/55 via-[40%] to-transparent to-[74%]"
        aria-hidden
      />
      <div
        className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-black/20"
        aria-hidden
      />

      <div className="relative z-10 mx-auto flex min-h-[54vh] max-w-[1400px] items-center px-5 py-16 md:min-h-[60vh] md:px-8 md:py-20">
        <h2 className="intro-hurme max-w-xl text-[clamp(2.5rem,6vw,5rem)] font-bold leading-[0.94] tracking-tight">
          {lines.map((line, i) => (
            <motion.span
              key={line}
              className={`block ${i === 2 ? "text-white/50" : "text-white"}`}
              initial={reduce ? false : { opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={{
                duration: 0.65,
                delay: 0.06 + i * 0.08,
                ease: [0.16, 1, 0.3, 1],
              }}
            >
              {line}
            </motion.span>
          ))}
        </h2>
      </div>
    </section>
  );
}
