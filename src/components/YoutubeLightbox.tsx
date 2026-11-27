"use client";

import {
  AnimatePresence,
  motion,
  useReducedMotion,
} from "motion/react";
import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { youtubeChannel } from "@/data/site";

export type LightboxVideo = {
  id: string;
  title: string;
  amharic: string;
  artist: string;
  tag: string;
};

type YoutubeLightboxProps = {
  video: LightboxVideo | null;
  onClose: () => void;
};

export function YoutubeLightbox({ video, onClose }: YoutubeLightboxProps) {
  const reduce = useReducedMotion();
  const titleId = useId();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!video) return;

    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);

    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [video, onClose]);

  if (typeof document === "undefined") return null;

  return createPortal(
    <AnimatePresence>
      {video ? (
        <motion.div
          key={video.id}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          className="fixed inset-0 z-[120] flex items-center justify-center p-4 md:p-8"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduce ? 0.15 : 0.35 }}
        >
          {/* Soft CRT haze */}
          <motion.button
            type="button"
            aria-label="Close video"
            className="absolute inset-0 cursor-default bg-black/85 backdrop-blur-md"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />

          <motion.div
            className="relative z-10 w-full max-w-[1100px] overflow-hidden border border-white/15 bg-[#080808] shadow-[0_40px_120px_rgba(0,0,0,0.75)]"
            initial={
              reduce
                ? { opacity: 1 }
                : { opacity: 0, y: 36, scale: 0.94, rotateX: 8 }
            }
            animate={{ opacity: 1, y: 0, scale: 1, rotateX: 0 }}
            exit={
              reduce
                ? { opacity: 0 }
                : { opacity: 0, y: 24, scale: 0.96 }
            }
            transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
            style={{ transformPerspective: 1200 }}
          >
            {/* Broadcast header */}
            <div className="flex items-center justify-between gap-4 border-b border-white/10 px-4 py-3 md:px-5">
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-[0.28em] text-white/45">
                  <span className="mr-2 inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-white" />
                  On air · {video.tag}
                </p>
                <h3
                  id={titleId}
                  className="intro-hurme mt-1 truncate text-base font-bold tracking-tight text-white md:text-lg"
                >
                  {video.title}
                  <span className="ml-2 font-normal text-white/45">
                    {video.amharic}
                  </span>
                </h3>
                <p className="truncate text-xs text-white/50">{video.artist}</p>
              </div>

              <button
                ref={closeRef}
                type="button"
                onClick={onClose}
                className="intro-hurme flex h-10 w-10 shrink-0 items-center justify-center border border-white/25 text-sm text-white transition hover:border-white/60 hover:bg-white/5"
                aria-label="Close"
              >
                ✕
              </button>
            </div>

            {/* Screen */}
            <div className="relative aspect-video bg-black">
              <iframe
                key={video.id}
                src={`https://www.youtube.com/embed/${video.id}?autoplay=1&rel=0&modestbranding=1&playsinline=1`}
                title={`${video.title} — ${video.artist}`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                allowFullScreen
                className="absolute inset-0 h-full w-full"
              />
              <div className="scanlines pointer-events-none absolute inset-0 opacity-20" />
              <div
                className="pointer-events-none absolute inset-0 opacity-30 mix-blend-soft-light"
                style={{
                  backgroundImage:
                    "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.5'/%3E%3C/svg%3E\")",
                }}
                aria-hidden
              />
            </div>

            {/* Footer plate */}
            <div className="flex flex-col gap-3 border-t border-white/10 px-4 py-3 sm:flex-row sm:items-center sm:justify-between md:px-5">
              <p className="text-[10px] uppercase tracking-[0.24em] text-white/40">
                Birbaux Records · SewMehon Films
              </p>
              <a
                href={`https://www.youtube.com/watch?v=${video.id}`}
                target="_blank"
                rel="noreferrer"
                className="text-[10px] uppercase tracking-[0.22em] text-white/65 transition hover:text-white"
              >
                Open on YouTube →
              </a>
              <a
                href={youtubeChannel.href}
                target="_blank"
                rel="noreferrer"
                className="text-[10px] uppercase tracking-[0.22em] text-white/65 transition hover:text-white sm:ml-auto"
              >
                Full channel →
              </a>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}
