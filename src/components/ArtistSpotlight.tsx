"use client";

import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import { Reveal } from "@/components/Reveal";
import { type FeaturedArtist, featuredArtists } from "@/data/artists";

const artists = featuredArtists;

type Artist = FeaturedArtist;

function ArtistCard({
  artist: a,
  index: i,
}: {
  artist: Artist;
  index: number;
}) {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);

  // 0 when the card enters the viewport, 1 once it sits mid-screen.
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 0.95", "center 0.5"],
  });
  // The record slides out of the sleeve and turns as you scroll.
  const slide = useSpring(
    useTransform(
      scrollYProgress,
      [0, 1],
      reduce ? ["32%", "32%"] : ["6%", "34%"],
    ),
    { stiffness: 50, damping: 22 },
  );
  const turn = useTransform(
    scrollYProgress,
    [0, 1],
    reduce ? [0, 0] : [0, 420],
  );

  return (
    <Link
      href={`/artists/${a.slug}`}
      className="group block focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-ink"
    >
      <div
        ref={ref}
        className="relative mr-[14%] aspect-square transition-transform duration-500 ease-out group-hover:-translate-y-2"
      >
        {/* Vinyl, tucked behind the sleeve */}
        <motion.div
          aria-hidden
          style={{ x: slide }}
          className="absolute left-[12%] top-[6%] z-0 h-[88%] w-[88%]"
        >
          <div className="h-full w-full transition-transform duration-700 ease-out group-hover:translate-x-[8%]">
            <motion.div
              style={{ rotate: turn }}
              className="relative h-full w-full rounded-full border border-white/15 bg-[repeating-radial-gradient(circle,#161616_0,#161616_2px,#262626_3px,#262626_4px)] shadow-[0_14px_44px_rgba(0,0,0,0.7)]"
            >
              <div className="absolute inset-0 rounded-full bg-[conic-gradient(from_0deg,transparent_0,rgba(255,255,255,0.16)_8%,transparent_22%,transparent_50%,rgba(255,255,255,0.16)_58%,transparent_72%)]" />
              <div className="absolute left-1/2 top-1/2 h-[36%] w-[36%] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-full border border-white/30">
                <Image
                  src={a.src}
                  alt=""
                  fill
                  sizes="140px"
                  className={a.imgClass}
                />
              </div>
              <span className="absolute left-1/2 top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-bg" />
            </motion.div>
          </div>
        </motion.div>

        {/* Sleeve */}
        <div className="relative z-10 h-full w-full overflow-hidden border border-white/10 bg-bg-elevated shadow-[0_24px_70px_rgba(0,0,0,0.75)]">
          <Image
            src={a.src}
            alt={`${a.first} ${a.last}`}
            fill
            sizes="(min-width: 1280px) 520px, (min-width: 768px) 42vw, 85vw"
            className={a.imgClass}
          />
          <div
            aria-hidden
            className="absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent"
          />
          <span className="absolute left-3 top-3 text-[11px] uppercase tracking-[0.2em] text-white">
            0{i + 1}
          </span>
          <span className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-3">
            <span className="text-[11px] uppercase tracking-[0.2em] text-white/80">
              {a.meta}
            </span>
            {/* Level bars, alive on hover */}
            <span aria-hidden className="flex h-4 items-end gap-[3px]">
              {[0.5, 1, 0.7, 0.9].map((h, b) => (
                <span
                  key={b}
                  style={{
                    height: `${h * 100}%`,
                    animationDelay: `${b * 120}ms`,
                  }}
                  className="w-[3px] origin-bottom bg-white/80 motion-safe:group-hover:animate-[eq_0.9s_ease-in-out_infinite]"
                />
              ))}
            </span>
          </span>
        </div>
      </div>

      <div className="mt-8 flex items-end justify-between gap-4">
        <div className="min-w-0">
          <h3 className="font-display text-2xl font-extrabold leading-none tracking-tight md:text-3xl">
            {a.first}
            <span className="text-transparent [-webkit-text-stroke:1px_var(--ink)]">
              {" "}
              {a.last}
            </span>
          </h3>
          <p className="mt-3 text-sm text-ink-muted">
            {a.release}{" "}
            <span lang="am" className="ml-1 text-ink-muted/70">
              {a.amharic}
            </span>
          </p>
        </div>
        <span className="flex shrink-0 items-center gap-2 rounded-full border border-ink px-4 py-2 text-sm transition group-hover:bg-ink group-hover:text-bg">
          View artist
        </span>
      </div>
    </Link>
  );
}

export function ArtistSpotlight() {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const watermarkY = useSpring(
    useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [60, -60]),
    { stiffness: 30, damping: 28 },
  );
  const rightY = useSpring(
    useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [50, -50]),
    { stiffness: 40, damping: 26 },
  );

  return (
    <section
      ref={ref}
      id="featured-artists"
      className="relative overflow-hidden border-y border-line bg-bg py-28 md:py-44"
    >
      {/* Ghost word behind the cards */}
      <motion.p
        aria-hidden
        style={{ y: watermarkY }}
        className="intro-hurme pointer-events-none absolute left-1/2 top-[52%] z-0 -translate-x-1/2 -translate-y-1/2 select-none whitespace-nowrap text-[clamp(7rem,26vw,22rem)] font-bold tracking-tighter text-white/[0.035]"
      >
        VAULT
      </motion.p>

      <div className="relative z-10 mx-auto max-w-[1280px] px-5 md:px-8">
        <Reveal className="mb-16 flex flex-col items-center text-center md:mb-24">
          <span
            aria-hidden
            className="mb-5 h-10 w-px bg-gradient-to-b from-transparent via-white/45 to-white/15"
          />
          <p className="mb-3 text-[10px] font-light uppercase tracking-[0.34em] text-white/45">
            Featured artists ·{" "}
            <span className="tabular-nums text-white/80">
              {String(artists.length).padStart(2, "0")}
            </span>
          </p>
          <h2 className="intro-hurme text-[clamp(1.9rem,4.5vw,3.25rem)] font-bold leading-[1.05] tracking-tight text-white">
            Artists on <span className="text-white/45">Birbaux.</span>
          </h2>
        </Reveal>

        <div className="grid gap-20 md:grid-cols-2 md:gap-16">
          {artists.map((artist, i) => (
            <Reveal key={artist.slug} delay={i * 0.1} className={i % 2 ? "md:mt-24" : undefined}>
              {i % 2 ? (
                <motion.div style={{ y: rightY }}>
                  <ArtistCard artist={artist} index={i} />
                </motion.div>
              ) : (
                <ArtistCard artist={artist} index={i} />
              )}
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
