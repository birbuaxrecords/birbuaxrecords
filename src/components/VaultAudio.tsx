"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { frequencies } from "@/data/site";
import { registerMusicStarter } from "@/lib/introSignal";

/** Homepage theme: plays as the intro ends (loops). */
export const VAULT_TRACK = {
  ...frequencies[2],
  /** The theme file is a Solomon Tigabe cut, not the Aschalew live cut it was spread from. */
  artist: "Solomon Tigabe",
  title: "Shir Bila",
  audio: "/audio/birbaux-theme.m4a",
  /** Fallback for browsers without AAC (e.g. some Chromium/Linux builds). */
  audioFallback: "/audio/birbaux-theme.mp3",
};

/** Pick the theme file this browser can actually decode. */
export function vaultTrackSrc(): string {
  if (typeof document === "undefined") return VAULT_TRACK.audio;
  const probe = document.createElement("audio");
  return probe.canPlayType('audio/mp4; codecs="mp4a.40.2"')
    ? VAULT_TRACK.audio
    : VAULT_TRACK.audioFallback;
}

/** Starting volume (0–1): the slider opens at about a quarter. */
export const DEFAULT_VOLUME = 0.25;

const activeFades = new WeakMap<HTMLAudioElement, () => void>();

/** Stop any running fade without touching the volume (the user took over). */
function stopFade(audio: HTMLAudioElement) {
  activeFades.get(audio)?.();
  activeFades.delete(audio);
}

/** Ramp volume to target; returns a cancel fn. */
function fadeTo(audio: HTMLAudioElement, target: number, ms = 1400) {
  stopFade(audio);
  let raf = 0;
  const from = audio.volume;
  const t0 = performance.now();
  const step = (now: number) => {
    const u = Math.min(1, (now - t0) / ms);
    audio.volume = from + (target - from) * u * u;
    if (u < 1) raf = requestAnimationFrame(step);
  };
  raf = requestAnimationFrame(step);
  activeFades.set(audio, () => cancelAnimationFrame(raf));
  return () => {
    cancelAnimationFrame(raf);
    audio.volume = target;
  };
}

type VaultAudioValue = {
  track: typeof VAULT_TRACK;
  playing: boolean;
  volume: number;
  muted: boolean;
  playhead: number;
  duration: number;
  play: () => void;
  pause: () => void;
  toggle: () => void;
  seek: (ratio: number, andPlay?: boolean) => void;
  setVolumeLevel: (level: number, nextMuted?: boolean) => void;
  toggleMute: () => void;
  beginScrub: () => void;
  endScrub: () => void;
  /** Try to start the track now (fading in); if the browser blocks it, start on the first click/tap/key. Returns cleanup. */
  requestAutoplay: () => () => void;
  /** True while the track plays muted because the browser has not allowed sound yet. */
  soundLocked: boolean;
  /** Turn the sound on (call inside a click/tap/key handler). */
  unlockSound: () => void;
  /** Called from a volume control's tap: start/unmute the track if it is not playing (unless the visitor paused it). */
  wake: () => void;
  /** Pause for a video etc.; nothing restarts the music until resume(). */
  suspend: () => void;
  /** Lift a suspend; plays again only if it was playing (or was due to start). */
  resume: () => void;
};

const VaultAudioContext = createContext<VaultAudioValue | null>(null);

export function VaultAudioProvider({ children }: { children: ReactNode }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const scrubbingRef = useRef(false);
  const volumeBeforeMute = useRef(DEFAULT_VOLUME);
  /** Set while a video is playing: { was } = should it resume afterwards. */
  const suspended = useRef<{ was: boolean } | null>(null);
  /** The visitor pressed pause; volume taps must not restart the track. */
  const userPaused = useRef(false);

  const [playing, setPlaying] = useState(false);
  const [volume, setVolume] = useState(DEFAULT_VOLUME);
  const [muted, setMuted] = useState(false);
  /** Playing muted only because sound is not allowed yet (not the visitor's choice). */
  const lockedRef = useRef(false);
  const [soundLocked, setSoundLocked] = useState(false);
  const [playhead, setPlayhead] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    const audio = new Audio(vaultTrackSrc());
    audio.preload = "auto";
    audio.loop = true;
    audio.volume = DEFAULT_VOLUME;
    audioRef.current = audio;

    // iOS Safari ignores HTMLMediaElement.volume (read-only, always 1), so the
    // volume slider does nothing there. Detect that and route the element
    // through a Web Audio GainNode, exposing the same `volume` property.
    let teardownGain: (() => void) | undefined;
    audio.volume = 0.5;
    if (Math.abs(audio.volume - 0.5) > 0.01) {
      let level = DEFAULT_VOLUME;
      let gain: GainNode | null = null;
      let ctx: AudioContext | null = null;
      Object.defineProperty(audio, "volume", {
        configurable: true,
        get: () => level,
        set: (v: number) => {
          level = Math.min(1, Math.max(0, Number(v) || 0));
          if (gain) gain.gain.value = level;
        },
      });
      const GESTURES = ["touchend", "click", "keydown"] as const;
      const build = () => {
        // Must run inside a real activation event (touchend / click / key),
        // otherwise the context stays suspended and the element is silent.
        const Ctor: typeof AudioContext | undefined =
          window.AudioContext ??
          (window as unknown as { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext;
        if (!Ctor) return;
        try {
          if (!ctx) {
            ctx = new Ctor();
            gain = ctx.createGain();
            gain.gain.value = level;
            ctx.createMediaElementSource(audio).connect(gain);
            gain.connect(ctx.destination);
            ctx.addEventListener("statechange", () => {
              if (ctx && ctx.state === "suspended") void ctx.resume();
            });
          }
          // Keep trying on every gesture until the context is really running.
          void ctx.resume().then(() => {
            if (ctx?.state === "running") {
              GESTURES.forEach((ev) =>
                window.removeEventListener(ev, build, true),
              );
            }
          });
        } catch {
          /* leave the element on its normal output */
        }
      };
      GESTURES.forEach((ev) => window.addEventListener(ev, build, true));
      teardownGain = () => {
        GESTURES.forEach((ev) => window.removeEventListener(ev, build, true));
        void ctx?.close().catch(() => undefined);
      };
    } else {
      audio.volume = DEFAULT_VOLUME;
    }

    const onMeta = () => setDuration(audio.duration || 0);
    const onTime = () => {
      if (scrubbingRef.current || !audio.duration) return;
      setPlayhead(audio.currentTime / audio.duration);
    };
    const onPlay = () => setPlaying(true);
    const onPause = () => setPlaying(false);

    audio.addEventListener("loadedmetadata", onMeta);
    audio.addEventListener("timeupdate", onTime);
    audio.addEventListener("play", onPlay);
    audio.addEventListener("pause", onPause);

    return () => {
      teardownGain?.();
      audio.pause();
      audio.removeEventListener("loadedmetadata", onMeta);
      audio.removeEventListener("timeupdate", onTime);
      audio.removeEventListener("play", onPlay);
      audio.removeEventListener("pause", onPause);
      audioRef.current = null;
    };
  }, []);

  /** Unmute a track that started muted. Must run inside a click/tap/key handler. */
  const unlockSound = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !lockedRef.current) return;
    lockedRef.current = false;
    setSoundLocked(false);
    setMuted(false);
    const target = volumeBeforeMute.current || DEFAULT_VOLUME;
    audio.muted = false;
    audio.volume = 0;
    if (audio.paused && !suspended.current) {
      void audio.play().catch(() => undefined);
    }
    fadeTo(audio, target);
  }, []);

  /**
   * Start now. Resolves true when sound is audible. If the browser blocks
   * sound, the track starts muted instead (always allowed) and resolves false;
   * the next click/tap/key calls this again, which unmutes it.
   */
  const startMusic = useCallback((): Promise<boolean> => {
    const audio = audioRef.current;
    if (!audio) return Promise.resolve(false);
    if (!audio.paused) {
      if (lockedRef.current) unlockSound();
      return Promise.resolve(true);
    }
    if (suspended.current) {
      suspended.current.was = true;
      return Promise.resolve(true);
    }
    const target = audio.volume || DEFAULT_VOLUME;
    audio.volume = 0;
    return audio.play().then(
      () => {
        fadeTo(audio, target);
        return true;
      },
      () => {
        // Sound blocked: play muted so the player is already moving.
        audio.volume = target;
        audio.muted = true;
        return audio.play().then(
          () => {
            lockedRef.current = true;
            volumeBeforeMute.current = target;
            setSoundLocked(true);
            setMuted(true);
            return false;
          },
          () => {
            audio.muted = false;
            return false;
          },
        );
      },
    );
  }, [unlockSound]);

  useEffect(() => registerMusicStarter(startMusic), [startMusic]);

  const play = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (suspended.current) {
      suspended.current.was = true;
      return;
    }
    userPaused.current = false;
    audio.muted = muted;
    void audio.play().catch(() => setPlaying(false));
  }, [muted]);

  const pause = useCallback(() => {
    userPaused.current = true;
    audioRef.current?.pause();
  }, []);

  const toggle = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    // Playing silently while waiting for permission: a tap means "sound on".
    if (lockedRef.current && !audio.paused) {
      unlockSound();
      return;
    }
    if (audio.paused) play();
    else pause();
  }, [pause, play, unlockSound]);

  const seek = useCallback(
    (ratio: number, andPlay = true) => {
      const audio = audioRef.current;
      if (!audio) return;
      const t = Math.min(1, Math.max(0, ratio));
      setPlayhead(t);
      if (audio.duration) audio.currentTime = t * audio.duration;
      if (andPlay) play();
    },
    [play],
  );

  const setVolumeLevel = useCallback((next: number, nextMuted?: boolean) => {
    const audio = audioRef.current;
    const level = Math.min(1, Math.max(0, next));
    const isMuted = nextMuted ?? level === 0;
    if (!isMuted && lockedRef.current) {
      lockedRef.current = false;
      setSoundLocked(false);
    }
    setVolume(level);
    setMuted(isMuted);
    if (audio) {
      stopFade(audio);
      audio.muted = isMuted;
      audio.volume = level === 0 ? 0 : level;
    }
  }, []);

  const wake = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || userPaused.current) return;
    if (suspended.current) {
      suspended.current.was = true;
      return;
    }
    if (lockedRef.current) {
      lockedRef.current = false;
      setSoundLocked(false);
      setMuted(false);
      audio.muted = false;
    }
    if (audio.paused) void audio.play().catch(() => undefined);
  }, []);

  const toggleMute = useCallback(() => {
    if (lockedRef.current) {
      unlockSound();
      return;
    }
    if (muted || volume === 0) {
      setVolumeLevel(volumeBeforeMute.current || DEFAULT_VOLUME, false);
    } else {
      volumeBeforeMute.current = volume;
      setVolumeLevel(volume, true);
    }
  }, [muted, setVolumeLevel, unlockSound, volume]);

  const beginScrub = useCallback(() => {
    scrubbingRef.current = true;
  }, []);

  const endScrub = useCallback(() => {
    scrubbingRef.current = false;
  }, []);

  const requestAutoplay = useCallback(() => {
    const current = audioRef.current;
    if (!current) return () => {};
    const audio: HTMLAudioElement = current;

    if (!audio.paused) return () => {};

    let cancelled = false;
    let stopFade: (() => void) | undefined;
    // Only these grant "user activation" for sound (wheel/scroll do not).
    const GESTURES = [
      "pointerdown",
      "pointerup",
      "click",
      "touchend",
      "keydown",
    ] as const;

    const fadeIn = () => {
      const target = audio.volume || DEFAULT_VOLUME;
      audio.volume = 0;
      stopFade = fadeTo(audio, target);
    };

    const removeGestures = () => {
      GESTURES.forEach((ev) => window.removeEventListener(ev, unlock));
    };

    const tryPlay = () => {
      if (suspended.current) {
        suspended.current.was = true; // start when the video closes
        removeGestures();
        return Promise.resolve();
      }
      return audio.play().then(
        () => {
          if (cancelled) return;
          removeGestures();
          if (!audio.muted) fadeIn();
        },
        () => {
          /* blocked: wait for a real gesture */
        },
      );
    };

    function unlock() {
      if (cancelled || !audio.paused) {
        removeGestures();
        return;
      }
      void tryPlay();
    }

    GESTURES.forEach((ev) =>
      window.addEventListener(ev, unlock, { passive: true }),
    );
    void tryPlay();

    return () => {
      cancelled = true;
      stopFade?.();
      removeGestures();
    };
  }, []);

  const suspend = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || suspended.current) return;
    suspended.current = { was: !audio.paused };
    audio.pause();
  }, []);

  const resume = useCallback(() => {
    const audio = audioRef.current;
    const s = suspended.current;
    suspended.current = null;
    if (audio && s?.was) void audio.play().catch(() => undefined);
  }, []);

  const value = useMemo<VaultAudioValue>(
    () => ({
      track: VAULT_TRACK,
      playing,
      volume,
      muted,
      playhead,
      duration,
      play,
      pause,
      toggle,
      seek,
      setVolumeLevel,
      wake,
      toggleMute,
      beginScrub,
      endScrub,
      requestAutoplay,
      soundLocked,
      unlockSound,
      suspend,
      resume,
    }),
    [
      beginScrub,
      duration,
      endScrub,
      muted,
      pause,
      play,
      playhead,
      playing,
      requestAutoplay,
      resume,
      seek,
      setVolumeLevel,
      soundLocked,
      suspend,
      toggle,
      toggleMute,
      unlockSound,
      volume,
      wake,
    ],
  );

  return (
    <VaultAudioContext.Provider value={value}>
      {children}
    </VaultAudioContext.Provider>
  );
}

export function useVaultAudio() {
  const ctx = useContext(VaultAudioContext);
  if (!ctx) {
    throw new Error("useVaultAudio must be used within VaultAudioProvider");
  }
  return ctx;
}
