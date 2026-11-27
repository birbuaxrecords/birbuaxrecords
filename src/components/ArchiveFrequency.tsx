"use client";

import Image from "next/image";
import { useReducedMotion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { youtubeChannel, youtubeVideos } from "@/data/site";
import { Reveal } from "@/components/Reveal";
import { useVaultAudio } from "@/components/VaultAudio";
import {
  YoutubeLightbox,
  type LightboxVideo,
} from "@/components/YoutubeLightbox";

function thumb(id: string) {
  return `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
}

/**
 * "Watch the signal" — a quiet, classic film strip.
 * Swipe / trackpad / arrows slide one film at a time (native scroll-snap).
 * Opening a film suspends the background music; closing resumes it.
 */
export function ArchiveFrequency() {
  const reduce = useReducedMotion();
  const trackRef = useRef<HTMLOListElement>(null);
  const [index, setIndex] = useState(0);
  const [atStart, setAtStart] = useState(true);
  const [atEnd, setAtEnd] = useState(false);
  const [video, setVideo] = useState<LightboxVideo | null>(null);
  const { suspend, resume } = useVaultAudio();
  const count = youtubeVideos.length;

  const stepPx = () => {
    const track = trackRef.current;
    const card = track?.firstElementChild as HTMLElement | null;
    if (!track || !card) return 0;
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    return card.offsetWidth + gap;
  };

  const sync = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    const step = stepPx();
    const max = track.scrollWidth - track.clientWidth;
    setIndex(step ? Math.min(count - 1, Math.round(track.scrollLeft / step)) : 0);
    setAtStart(track.scrollLeft <= 2);
    setAtEnd(track.scrollLeft >= max - 2);
  }, [count]);

  useEffect(() => {
    sync();
    window.addEventListener("resize", sync);
    return () => window.removeEventListener("resize", sync);
  }, [sync]);

  const slide = (dir: 1 | -1) => {
    trackRef.current?.scrollBy({
      left: dir * stepPx(),
      behavior: reduce ? "auto" : "smooth",
    });
  };

  const open = (v: LightboxVideo) => {
    suspend(); // silence the vault while the film plays
    setVideo(v);
  };

  const close = useCallback(() => {
    setVideo(null);
    resume();
  }, [resume]);

  return (
    <section
      aria-label="Birbaux Records on YouTube"
      className="relative overflow-hidden pt-10 pb-28 md:pt-14 md:pb-36"
    >
      <div className="mx-auto max-w-[1400px] px-5 md:px-8">
        {/* Header */}
        <Reveal>
          <div className="mb-10 flex flex-col gap-6 md:mb-12 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="mb-3 text-[10px] uppercase tracking-[0.3em] text-ink-muted">
                YouTube · {youtubeChannel.label}
              </p>
              <h2 className="font-display text-4xl font-extrabold tracking-tight md:text-6xl">
                Watch the signal.
              </h2>
            </div>

            <div className="flex items-center gap-5">
              <p className="text-[11px] tabular-nums tracking-[0.24em] text-ink-muted">
                <span className="text-white">{String(index + 1).padStart(2, "0")}</span>
                {" / "}
                {String(count).padStart(2, "0")}
              </p>
              <div className="flex items-center gap-2">
                <ArrowButton label="Previous film" dir={-1} disabled={atStart} onClick={() => slide(-1)} />
                <ArrowButton label="Next film" dir={1} disabled={atEnd} onClick={() => slide(1)} />
              </div>
            </div>
          </div>
        </Reveal>

        {/* The strip */}
        <ol
          ref={trackRef}
          onScroll={sync}
          aria-label="Films"
          className="af-track -mx-5 flex snap-x snap-mandatory scroll-px-5 gap-5 overflow-x-auto px-5 md:-mx-8 md:scroll-px-8 md:gap-8 md:px-8"
        >
          {youtubeVideos.map((v, i) => (
            <li
              key={v.id}
              className="w-[82vw] shrink-0 snap-start sm:w-[46vw] md:w-auto md:basis-[calc((100%-4rem)/3)]"
            >
              <button
                type="button"
                onClick={() => open(v)}
                aria-label={`Play ${v.title} — ${v.artist}`}
                className="group block w-full text-left outline-none"
              >
                <div className="relative aspect-video overflow-hidden bg-white/[0.04] ring-white/60 group-focus-visible:ring-1">
                  <Image
                    src={thumb(v.id)}
                    alt=""
                    fill
                    className="object-cover transition duration-700 ease-out group-hover:scale-[1.03]"
                    sizes="(max-width: 639px) 82vw, (max-width: 767px) 46vw, 33vw"
                  />
                  <div className="absolute inset-0 bg-black/25 transition duration-500 group-hover:bg-black/0" />
                  <span className="absolute bottom-4 left-4 flex h-11 w-11 items-center justify-center rounded-full bg-white/95 text-black shadow-[0_6px_20px_rgba(0,0,0,0.35)] transition duration-500 group-hover:scale-110">
                    <svg width="12" height="12" viewBox="0 0 18 18" aria-hidden className="ml-0.5 fill-current">
                      <path d="M3 1.5v15L16 9 3 1.5Z" />
                    </svg>
                  </span>
                </div>

                <div className="mt-5 flex gap-4 border-t border-white/10 pt-4">
                  <span className="pt-1 text-[11px] tabular-nums tracking-[0.2em] text-white/35">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-display text-xl font-bold leading-tight text-white md:text-2xl">
                      {v.title}
                      <span className="ml-2 text-base font-normal text-white/40">{v.amharic}</span>
                    </h3>
                    <p className="mt-1 truncate text-sm text-ink-muted">{v.artist}</p>
                  </div>
                </div>
              </button>
            </li>
          ))}
        </ol>

        {/* Footer */}
        <div className="mt-10 flex items-center justify-between gap-6 border-t border-white/10 pt-6">
          <p className="text-[10px] uppercase tracking-[0.28em] text-ink-muted">
            More on {youtubeChannel.label}
          </p>
          <a
            href={youtubeChannel.href}
            target="_blank"
            rel="noreferrer"
            className="group inline-flex shrink-0 items-center gap-2 whitespace-nowrap text-[11px] uppercase tracking-[0.24em] text-white/70 transition hover:text-white"
          >
            <span className="underline decoration-white/30 underline-offset-[6px] transition group-hover:decoration-white">
              Open channel
            </span>
            <span aria-hidden className="transition group-hover:translate-x-0.5">→</span>
          </a>
        </div>
      </div>

      <style>{`.af-track{scrollbar-width:none}.af-track::-webkit-scrollbar{display:none}`}</style>
      <YoutubeLightbox video={video} onClose={close} />
    </section>
  );
}

function ArrowButton({
  label,
  dir,
  disabled,
  onClick,
}: {
  label: string;
  dir: 1 | -1;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="flex h-10 w-10 items-center justify-center rounded-full border border-white/20 text-white transition hover:border-white/60 hover:bg-white/5 disabled:pointer-events-none disabled:opacity-30"
    >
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
    </button>
  );
}
