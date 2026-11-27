"use client";

import {
  AnimatePresence,
  motion,
  useReducedMotion,
} from "motion/react";
import { useEffect, useId, useRef, useState } from "react";
import { useVaultAudio, vaultTrackSrc } from "@/components/VaultAudio";
import { onIntroDone } from "@/lib/introSignal";

const BAR_COUNT = 64;

const HERO_LINES = ["Past Unearthed.", "Future Amplified."] as const;

function WaveTitle({ reduce }: { reduce: boolean | null }) {
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<"idle" | "wipe">("idle");
  const uid = useId().replace(/:/g, "");
  const maskId = `title-wave-${uid}`;

  useEffect(() => {
    if (reduce) return;
    const id = window.setInterval(() => {
      setPhase("wipe");
      window.setTimeout(() => {
        setIndex((i) => (i + 1) % HERO_LINES.length);
        setPhase("idle");
      }, 700);
    }, 4200);
    return () => window.clearInterval(id);
  }, [reduce]);

  // Reduced motion: show both lines stacked, no swap
  if (reduce) {
    return (
      <h1 className="hero-title max-w-[1400px] text-center text-[clamp(2.4rem,8.5vw,6.5rem)] font-extrabold leading-none tracking-tighter text-white">
        {HERO_LINES.map((line) => (
          <span key={line} className="block">
            {line}
          </span>
        ))}
      </h1>
    );
  }

  const line = HERO_LINES[index];

  return (
    <h1 className="relative w-full max-w-[1400px] text-center">
      <span className="sr-only">Past Unearthed. Future Amplified.</span>

      <div className="relative mx-auto flex min-h-[1.15em] items-center justify-center overflow-hidden px-2">
        <svg width="0" height="0" className="absolute" aria-hidden>
          <defs>
            <clipPath id={maskId} clipPathUnits="objectBoundingBox">
              <motion.path
                initial={false}
                animate={
                  phase === "wipe"
                    ? {
                        d: [
                          "M0,0 H0 Q0.05,0.5 0,1 H0 Z",
                          "M0,0 H1.05 Q1.1,0.5 1.05,1 H0 Z",
                        ],
                      }
                    : { d: "M0,0 H1.05 Q1.1,0.5 1.05,1 H0 Z" }
                }
                transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              />
            </clipPath>
          </defs>
        </svg>

        <AnimatePresence mode="wait">
          <motion.span
            key={line}
            className="hero-title hero-title-fancy block text-[clamp(2.4rem,8.5vw,6.5rem)] font-extrabold leading-none tracking-tighter text-white"
            style={{ clipPath: `url(#${maskId})` }}
            initial="hidden"
            animate="show"
            exit="exit"
            variants={{
              hidden: {},
              show: {
                transition: { staggerChildren: 0.028, delayChildren: 0.05 },
              },
              exit: {
                transition: { staggerChildren: 0.018, staggerDirection: -1 },
              },
            }}
          >
            {Array.from(line).map((char, i) => (
              <motion.span
                key={`${line}-${i}`}
                className="inline-block"
                variants={{
                  hidden: {
                    y: "0.55em",
                    opacity: 0,
                    filter: "blur(8px)",
                    rotate: -4,
                  },
                  show: {
                    y: "0em",
                    opacity: 1,
                    filter: "blur(0px)",
                    rotate: 0,
                    transition: {
                      type: "spring",
                      stiffness: 120,
                      damping: 16,
                    },
                  },
                  exit: {
                    y: ["0em", "-0.12em", "0.6em"],
                    opacity: [1, 1, 0],
                    filter: "blur(6px)",
                    transition: { duration: 0.45, ease: [0.4, 0, 0.2, 1] },
                  },
                }}
                style={{
                  // Soft wave offset per letter while idle
                  animationDelay: `${i * 0.05}s`,
                }}
              >
                {char === " " ? "\u00A0" : char}
              </motion.span>
            ))}
          </motion.span>
        </AnimatePresence>

        {/* Sweeping wave stroke during wipe */}
        <AnimatePresence>
          {phase === "wipe" ? (
            <motion.div
              key="wave-stroke"
              className="pointer-events-none absolute inset-y-0 w-[28%] max-w-[120px]"
              initial={{ left: "-10%", opacity: 0 }}
              animate={{ left: "105%", opacity: [0, 1, 1, 0] }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              aria-hidden
            >
              <div className="hero-title-wave h-full w-full" />
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

      <p className="mt-4 text-[10px] uppercase tracking-[0.32em] text-white/40">
        {index === 0 ? "Archive signal" : "Forward channel"}
      </p>
    </h1>
  );
}

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function fallbackWave(count: number) {
  return Array.from({ length: count }, (_, i) => {
    const t = i / count;
    const envelope = Math.sin(t * Math.PI) ** 0.65;
    const ripple =
      0.35 +
      0.45 * Math.abs(Math.sin(i * 0.55)) +
      0.2 * Math.abs(Math.sin(i * 1.7 + 0.4));
    return Math.min(1, envelope * ripple);
  });
}

async function peaksFromAudio(url: string, count: number) {
  const res = await fetch(url);
  const buf = await res.arrayBuffer();
  const ctx = new AudioContext();
  try {
    const decoded = await ctx.decodeAudioData(buf.slice(0));
    const data = decoded.getChannelData(0);
    const block = Math.floor(data.length / count) || 1;
    const peaks: number[] = [];
    for (let i = 0; i < count; i++) {
      let sum = 0;
      const start = i * block;
      const end = Math.min(start + block, data.length);
      for (let j = start; j < end; j++) sum += Math.abs(data[j] ?? 0);
      peaks.push(sum / (end - start || 1));
    }
    const max = Math.max(...peaks, 0.0001);
    return peaks.map((p) => Math.min(1, (p / max) ** 0.7));
  } finally {
    await ctx.close();
  }
}

/** Background video that starts on its own, including iOS (muted attribute set in JS, retried on first touch for Low Power Mode). */
function HeroVideo({ className, src }: { className: string; src: string }) {
  const ref = useRef<HTMLVideoElement | null>(null);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;
    v.muted = true;
    v.defaultMuted = true;
    v.setAttribute("muted", "");
    v.setAttribute("playsinline", "");
    v.setAttribute("webkit-playsinline", "");

    const GESTURES = ["touchstart", "touchend", "pointerdown", "click", "keydown"] as const;
    const off = () => {
      GESTURES.forEach((ev) => window.removeEventListener(ev, tryPlay));
      document.removeEventListener("visibilitychange", tryPlay);
      v.removeEventListener("canplay", tryPlay);
    };
    function tryPlay() {
      if (!v || v.offsetParent === null) return; // hidden breakpoint copy
      v.muted = true;
      v.play().then(off, () => undefined);
    }

    GESTURES.forEach((ev) =>
      window.addEventListener(ev, tryPlay, { passive: true }),
    );
    document.addEventListener("visibilitychange", tryPlay);
    v.addEventListener("canplay", tryPlay);
    tryPlay();
    return off;
  }, []);

  return (
    <video
      ref={ref}
      className={className}
      autoPlay
      muted
      loop
      playsInline
      disablePictureInPicture
      controls={false}
      poster="/images/hero-still.jpg"
      preload="auto"
    >
      <source src={src} type="video/mp4" />
    </video>
  );
}

export function Hero() {
  const reduce = useReducedMotion();
  const {
    track,
    playhead,
    duration,
    volume,
    muted,
    seek,
    setVolumeLevel,
    toggleMute,
    beginScrub,
    endScrub,
    toggle,
    requestAutoplay,
    wake,
  } = useVaultAudio();

  const [wave, setWave] = useState(() => fallbackWave(BAR_COUNT));
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    let cancelled = false;
    peaksFromAudio(vaultTrackSrc(), BAR_COUNT)
      .then((peaks) => {
        if (!cancelled) setWave(peaks);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [track.audio]);

  // Music starts as the intro screen finishes.
  useEffect(() => {
    let stop: (() => void) | undefined;
    const off = onIntroDone(() => {
      stop = requestAutoplay();
    });
    return () => {
      off();
      stop?.();
    };
  }, [requestAutoplay]);

  const currentSec = playhead * (duration || 0);
  const volLevel = muted ? 0 : volume;

  return (
    <section
      data-hero
      className="relative h-[100svh] overflow-hidden bg-bg [--antenna-y:32%] md:[--antenna-y:34%]"
    >
      {/* Master video */}
      <div className="absolute inset-0">
        <HeroVideo
          className="hero-video-grade hidden h-full w-full scale-[1.02] object-cover object-[center_42%] md:block"
          src="/video/hero.mp4"
        />
        <HeroVideo
          className="hero-video-grade h-full w-full scale-[1.02] object-cover object-[center_40%] md:hidden"
          src="/video/hero-mobile.mp4"
        />

        {/* CRT scan + film grain */}
        <div className="scanlines opacity-35" />
        <div className="hero-static absolute inset-0 opacity-28" aria-hidden />

        {/* Soft spotlight — lifts the TV head + torso */}
        <div className="hero-beam absolute inset-0" aria-hidden />

        {/* Edge vignette */}
        <div className="hero-vignette absolute inset-0" aria-hidden />
      </div>

      {/* Readout veil + bottom shadow — mid stays open so the figure reads */}
      <div className="hero-readout absolute inset-0 z-[1]" aria-hidden />
      <div
        className="hero-bottom-shadow absolute inset-x-0 bottom-0 z-[2] h-[36%]"
        aria-hidden
      />

      {/* Title on the antenna — swaps with a wave wipe */}
      <div className="pointer-events-none absolute inset-x-0 top-[var(--antenna-y)] z-10 flex -translate-y-1/2 justify-center px-4">
        <WaveTitle reduce={reduce} />
      </div>

      {/* Music strip */}
      <motion.div
        data-music-control
        className="absolute inset-x-0 bottom-10 z-20 flex flex-col items-center gap-2.5 px-6 md:bottom-14"
        initial={reduce ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.25, ease: [0.16, 1, 0.3, 1] }}
      >
        <div className="flex w-full max-w-md items-baseline justify-between gap-3">
          <p className="truncate text-[10px] uppercase tracking-[0.22em] text-white/75">
            {track.artist}
            <span className="mx-2 text-white/25">·</span>
            {track.title}
          </p>
          <p className="shrink-0 tabular-nums text-[10px] tracking-[0.12em] text-white/45">
            {formatTime(currentSec)}
          </p>
        </div>

        <div
          className="relative h-10 w-full max-w-md cursor-ew-resize touch-none select-none"
          onPointerDown={(e) => {
            beginScrub();
            setDragging(true);
            e.currentTarget.setPointerCapture(e.pointerId);
            const rect = e.currentTarget.getBoundingClientRect();
            seek((e.clientX - rect.left) / rect.width, true);
          }}
          onPointerMove={(e) => {
            if (!dragging) return;
            const rect = e.currentTarget.getBoundingClientRect();
            seek((e.clientX - rect.left) / rect.width, true);
          }}
          onPointerUp={() => {
            setDragging(false);
            endScrub();
          }}
          onPointerCancel={() => {
            setDragging(false);
            endScrub();
          }}
          role="slider"
          aria-label={`${track.artist} — ${track.title}`}
          aria-valuemin={0}
          aria-valuemax={Math.floor(duration) || 0}
          aria-valuenow={Math.floor(currentSec)}
          tabIndex={0}
          onKeyDown={(e) => {
            if (!duration) return;
            const step = 4 / duration;
            if (e.key === "ArrowRight" || e.key === "ArrowUp") {
              seek(playhead + step, true);
            }
            if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
              seek(playhead - step, true);
            }
            if (e.key === " " || e.key === "Enter") {
              e.preventDefault();
              toggle();
            }
          }}
        >
          <div className="absolute inset-0 flex items-center gap-[2px]">
            {wave.map((amp, i) => {
              const t = i / (wave.length - 1);
              const played = t <= playhead;
              return (
                <span
                  key={i}
                  className="flex-1 rounded-full"
                  style={{
                    height: `${16 + amp * 78}%`,
                    background: played
                      ? "rgba(245,245,245,0.9)"
                      : "rgba(245,245,245,0.2)",
                  }}
                />
              );
            })}
          </div>
          <div
            className="absolute top-0 bottom-0 w-px bg-white"
            style={{ left: `${playhead * 100}%` }}
          />
        </div>

        <div className="flex w-full max-w-md items-center gap-3">
          <button
            type="button"
            onClick={toggleMute}
            className="shrink-0 text-[10px] uppercase tracking-[0.28em] text-white/45 transition-colors hover:text-white"
            aria-label={muted || volume === 0 ? "Unmute" : "Mute"}
          >
            {muted || volume === 0 ? "Mute" : "Vol"}
          </button>
          <div
            className="relative h-5 max-w-[140px] flex-1 cursor-ew-resize touch-none select-none"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              const rect = e.currentTarget.getBoundingClientRect();
              setVolumeLevel((e.clientX - rect.left) / rect.width);
            }}
            onPointerMove={(e) => {
              if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
              const rect = e.currentTarget.getBoundingClientRect();
              setVolumeLevel(
                Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)),
              );
            }}
            onPointerUp={wake}
            onClick={wake}
            onTouchEnd={wake}
            role="slider"
            aria-label="Volume"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(volLevel * 100)}
            tabIndex={0}
          >
            <div className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-white/20" />
            <div
              className="absolute left-0 top-1/2 h-px -translate-y-1/2 bg-white/80"
              style={{ width: `${volLevel * 100}%` }}
            />
            <span
              className="absolute top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white"
              style={{ left: `${volLevel * 100}%` }}
            />
          </div>
        </div>
      </motion.div>
    </section>
  );
}
