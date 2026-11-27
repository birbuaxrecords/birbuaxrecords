"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { MasenqoLogo } from "@/components/MasenqoLogo";
import { getMusicStarter, signalIntroDone } from "@/lib/introSignal";

const CRITICAL = [
  "/images/hero-still.jpg",
  "/images/logo-white.png",
  "/images/logo-mark.svg",
  "/images/legend-1.jpg",
  "/images/mic-new.png",
] as const;

/**
 * Mark forms at ~2.3s (logo at 1.4x speed) → wordmark wipes in (0.8s) →
 * hold 0.6s → exit. About 3.7s in total, shown once per browser session.
 * Exit also waits for TEXT_MS + HOLD_MS after the mark actually forms,
 * so slow devices never cut the type short.
 */
const LOGO_SPEED = 1.4;
const INTRO_MS = 3200;
const TEXT_MS = 800;
const HOLD_MS = 600;
const SEEN_KEY = "birbaux-intro-seen";
const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * Browsers only allow sound after the visitor clicks, taps or presses a key
 * (moving the mouse or scrolling does not count). The track is already
 * playing muted by then; the first such gesture anywhere turns the sound on.
 */
function startMusicOnFirstGesture() {
  const events = ["pointerdown", "keydown", "touchend"] as const;
  const handler = (event: Event) => {
    const starter = getMusicStarter();
    if (!starter) return; // page without music: keep waiting for one that has it
    events.forEach((e) => window.removeEventListener(e, handler, true));
    // A click on the player itself is handled by its own controls.
    const target = event.target as Element | null;
    if (target?.closest?.("[data-music-control]")) return;
    void starter();
  };
  events.forEach((e) =>
    window.addEventListener(e, handler, { capture: true, passive: true }),
  );
}

function preloadImage(src: string) {
  return new Promise<void>((resolve) => {
    const img = new window.Image();
    img.onload = () => resolve();
    img.onerror = () => resolve();
    img.src = src;
  });
}

function preloadVideo(src: string) {
  return new Promise<void>((resolve) => {
    const video = document.createElement("video");
    video.preload = "auto";
    video.muted = true;
    video.playsInline = true;
    const done = () => {
      video.removeAttribute("src");
      video.load();
      resolve();
    };
    video.addEventListener("canplaythrough", done, { once: true });
    video.addEventListener("error", done, { once: true });
    window.setTimeout(done, INTRO_MS);
    video.src = src;
    video.load();
  });
}

/**
 * Start the music as soon as the player is ready: with sound if the browser
 * allows it, otherwise muted, with the sound unlocked on the first gesture.
 */
function kickMusic(isCancelled: () => boolean, then?: () => void) {
  const waitStart = performance.now();
  const go = () => {
    if (isCancelled()) return;
    const start = getMusicStarter();
    if (!start) {
      // The player may still be mounting; pages without music never register one.
      if (performance.now() - waitStart < 2500) window.setTimeout(go, 100);
      else {
        startMusicOnFirstGesture();
        then?.();
      }
      return;
    }
    void start().then((ok) => {
      if (isCancelled()) return;
      if (!ok) startMusicOnFirstGesture();
      then?.();
    });
  };
  go();
}

export function SiteLoader({ children }: { children: ReactNode }) {
  const reduce = useReducedMotion();
  const [show, setShow] = useState(true);
  const [exit, setExit] = useState(false);
  const [formed, setFormed] = useState(false);
  const [progress, setProgress] = useState(0);
  const formedAt = useRef<number | null>(null);
  /** Browser blocked autoplay → wait for the visitor's tap to start sound. */
  const [needTap, setNeedTap] = useState(false);
  const left = useRef(false);

  const leave = useCallback(() => {
    if (left.current) return;
    left.current = true;
    setNeedTap(false);
    setExit(true);
    signalIntroDone();
    try {
      window.sessionStorage.setItem(SEEN_KEY, "1");
    } catch {
      // Storage blocked: the intro simply plays again next time.
    }
    window.setTimeout(() => setShow(false), reduce ? 120 : 700);
  }, [reduce]);

  /** Tap / key on the Enter screen: start music inside the gesture, then go. */
  const enter = useCallback(() => {
    void getMusicStarter()?.();
    leave();
  }, [leave]);

  useEffect(() => {
    let cancelled = false;

    // Already seen this session: skip straight to the page.
    let seen = false;
    try {
      seen = window.sessionStorage.getItem(SEEN_KEY) === "1";
    } catch {
      seen = false;
    }
    if (seen) {
      left.current = true;
      signalIntroDone();
      kickMusic(() => cancelled);
      const id = window.requestAnimationFrame(() => setShow(false));
      return () => {
        cancelled = true;
        window.cancelAnimationFrame(id);
      };
    }

    const duration = reduce ? 900 : INTRO_MS;
    const started = performance.now();

    const isMobile = window.matchMedia("(max-width: 767px)").matches;
    void Promise.all([
      ...CRITICAL.map((src) => preloadImage(src)),
      preloadVideo(isMobile ? "/video/hero-mobile.mp4" : "/video/hero.mp4"),
      document.fonts.ready,
    ]);

    let raf = 0;
    const tick = () => {
      if (cancelled) return;
      const t = Math.min(1, (performance.now() - started) / duration);
      setProgress(1 - Math.pow(1 - t, 1.6));
      const now = performance.now();
      const textHeld =
        reduce ||
        (formedAt.current !== null &&
          now - formedAt.current >= TEXT_MS + HOLD_MS) ||
        now - started > INTRO_MS + 3000; // safety net
      if (t < 1 || !textHeld) {
        raf = window.requestAnimationFrame(tick);
      } else {
        // Intro done: start the music (muted if sound is blocked), then go in.
        kickMusic(() => cancelled, leave);
      }
    };
    raf = window.requestAnimationFrame(tick);

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(raf);
    };
  }, [reduce, leave]);

  useEffect(() => {
    if (!needTap) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === " " || e.key === "Escape") enter();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [needTap, enter]);

  useEffect(() => {
    if (!show) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [show]);

  const pct = Math.min(100, Math.round(progress * 100));

  return (
    <>
      <AnimatePresence>
        {show ? (
          <motion.div
            key="site-intro"
            className="intro-hurme fixed inset-0 z-[100] overflow-hidden bg-[#050505]"
            initial={false}
            animate={exit ? { opacity: 0 } : { opacity: 1 }}
            transition={{ duration: 0.6, ease: EASE, delay: exit ? 0.1 : 0 }}
            aria-busy={!needTap}
            aria-label="Loading Birbaux Records"
            onClick={needTap ? enter : undefined}
            style={{ cursor: needTap ? "pointer" : undefined }}
          >
            {/* Stage light: dim at first, opens when the mark lands */}
            <motion.div
              className="pointer-events-none absolute left-1/2 top-1/2 h-[120vmin] w-[120vmin] -translate-x-1/2 -translate-y-1/2 rounded-full"
              style={{
                background:
                  "radial-gradient(closest-side, rgba(255,255,255,0.075), rgba(255,255,255,0.02) 55%, transparent 75%)",
              }}
              initial={reduce ? false : { opacity: 0.35, scale: 0.8 }}
              animate={{ opacity: formed ? 1 : 0.35, scale: formed ? 1 : 0.8 }}
              transition={{ duration: 1.2, ease: EASE }}
              aria-hidden
            />

            {/* Fine vignette for depth */}
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "radial-gradient(ellipse at center, transparent 45%, rgba(0,0,0,0.65) 100%)",
              }}
              aria-hidden
            />

            {/* Mark at centre → glides left as the type wipes in → lockup centred. */}
            <motion.div
              className="absolute inset-0 flex items-center justify-center"
              animate={
                exit && !reduce
                  ? { scale: 1.25, opacity: 0, filter: "blur(10px)" }
                  : { scale: 1, opacity: 1, filter: "blur(0px)" }
              }
              transition={{ duration: 0.7, ease: [0.7, 0, 0.84, 0] }}
            >
              {/*
                Horizontal lockup, measured from the official artwork
                (box --s; mark height = 0.5742 × box, centred in the box).
                The mark performs alone at centre; as the type wipes in,
                the whole lockup glides left so mark + type end centred.
              */}
              <div
                className="relative"
                style={
                  {
                    "--s": "min(32vmin, 200px)",
                    width: "var(--s)",
                    height: "var(--s)",
                    transform: formed
                      ? "translateX(calc(var(--s) * -0.874))"
                      : "translateX(0)",
                    transition: reduce
                      ? "none"
                      : `transform ${TEXT_MS}ms cubic-bezier(0.65,0,0.35,1)`,
                  } as CSSProperties
                }
              >
                <MasenqoLogo
                  replayKey="intro"
                  speed={LOGO_SPEED}
                  onComplete={() => {
                    formedAt.current = performance.now();
                    setFormed(true);
                  }}
                  className="block h-full w-full"
                />
                {/* Official "Birbaux Records." type from the lockup */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/images/wordmark-white.png"
                  alt="Birbaux Records"
                  draggable={false}
                  className="pointer-events-none absolute h-auto max-w-none select-none"
                  style={{
                    left: "calc(var(--s) * 0.8205)",
                    top: "calc(var(--s) * 0.1429)",
                    width: "calc(var(--s) * 1.717)",
                    opacity: formed ? 1 : 0,
                    clipPath: formed ? "inset(0 0 0 0)" : "inset(0 100% 0 0)",
                    transition: reduce
                      ? "none"
                      : `clip-path ${TEXT_MS}ms cubic-bezier(0.65,0,0.35,1) 80ms, opacity 400ms ease 80ms`,
                  }}
                />
              </div>
            </motion.div>

            {/* Sound gate — only when the browser blocked autoplay */}
            <AnimatePresence>
              {needTap && !exit ? (
                <motion.button
                  key="enter"
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    enter();
                  }}
                  className="absolute bottom-[18%] left-1/2 flex -translate-x-1/2 items-center gap-3 rounded-full border border-white/25 px-6 py-3 text-[11px] font-medium uppercase tracking-[0.32em] text-white transition-colors hover:border-white/70 hover:bg-white/5 focus-visible:outline focus-visible:outline-1 focus-visible:outline-white"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.5, ease: EASE }}
                  autoFocus
                  aria-label="Enter Birbaux Records with sound"
                >
                  <svg
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden
                  >
                    <path d="M4 9v6h4l5 4V5L8 9H4Z" fill="currentColor" />
                    <motion.path
                      d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      animate={{ opacity: [0.35, 1, 0.35] }}
                      transition={{
                        duration: 1.6,
                        repeat: Infinity,
                        ease: "easeInOut",
                      }}
                    />
                  </svg>
                  Enter · Sound on
                </motion.button>
              ) : null}
            </AnimatePresence>

            {/* Hairline loader — the string at rest */}
            <motion.div
              className="absolute inset-x-0 bottom-9 mx-auto flex w-[min(320px,70vw)] flex-col items-center gap-3 md:bottom-11"
              animate={{ opacity: exit ? 0 : 1 }}
              transition={{ duration: 0.3 }}
            >
              <div className="relative h-px w-full bg-white/10">
                <div
                  className="absolute inset-y-0 left-1/2 -translate-x-1/2 bg-white/80"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <div className="flex w-full justify-between text-[9px] font-light uppercase tracking-[0.3em] text-white/30">
                <span>
                  {needTap ? "Tap anywhere to enter" : "Opening the vault"}
                </span>
                <span className="tabular-nums">
                  {String(pct).padStart(3, "0")}
                </span>
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <motion.div
        initial={false}
        animate={{ opacity: show && !exit ? 0 : 1 }}
        transition={{ duration: 0.5, ease: EASE, delay: exit ? 0.25 : 0 }}
      >
        {children}
      </motion.div>
    </>
  );
}
