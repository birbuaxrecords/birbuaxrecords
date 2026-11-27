"use client";

import { AnimatePresence, motion } from "motion/react";
import { useVaultAudio } from "@/components/VaultAudio";

/**
 * Shown while the music plays muted because the browser has not allowed
 * sound yet. Any click, tap or key press on the page also turns it on.
 */
export function SoundPrompt() {
  const { soundLocked, unlockSound } = useVaultAudio();

  return (
    <AnimatePresence>
      {soundLocked ? (
        <motion.button
          key="sound-prompt"
          type="button"
          data-music-control
          onClick={unlockSound}
          aria-label="Turn sound on"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 8 }}
          transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
          className="fixed bottom-5 right-5 z-[60] flex items-center gap-3 rounded-full bg-white py-3 pl-4 pr-5 text-sm font-medium text-black shadow-[0_10px_40px_rgba(0,0,0,0.55)] transition-colors hover:bg-neutral-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white md:bottom-8 md:right-8"
        >
          {/* Soft pulse so it is noticed, off for reduced motion */}
          <span
            aria-hidden
            className="pointer-events-none absolute inset-0 rounded-full ring-2 ring-white/60 motion-safe:animate-ping"
          />
          <span aria-hidden className="flex h-4 items-end gap-[3px]">
            {[0.45, 1, 0.7, 0.9].map((h, i) => (
              <span
                key={i}
                style={{
                  height: `${h * 100}%`,
                  animationDelay: `${i * 120}ms`,
                }}
                className="w-[3px] origin-bottom bg-black motion-safe:animate-[eq_0.9s_ease-in-out_infinite]"
              />
            ))}
          </span>
          Tap for sound
        </motion.button>
      ) : null}
    </AnimatePresence>
  );
}
