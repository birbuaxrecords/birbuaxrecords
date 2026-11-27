"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { useVaultAudio } from "@/components/VaultAudio";

export function StickyVaultDock() {
  const { playing, volume, muted, toggle, toggleMute, wake } = useVaultAudio();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const hero = document.querySelector<HTMLElement>("[data-hero]");
      setVisible(hero ? hero.getBoundingClientRect().bottom <= 48 : false);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <AnimatePresence>
      {visible ? (
        <motion.div
          key="vault-dock"
          data-music-control
          className="fixed bottom-5 left-5 z-50 flex flex-col items-center gap-3 md:bottom-8 md:left-8"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 12 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
        >
          <button
            type="button"
            onClick={() => {
              toggleMute();
              wake();
            }}
            className="flex h-10 w-10 items-center justify-center border border-white/40 text-white transition hover:bg-white hover:text-bg"
            aria-label={muted || volume === 0 ? "Unmute" : "Mute"}
            aria-pressed={muted || volume === 0}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
              <path
                d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4z"
                fill="currentColor"
              />
              {muted || volume === 0 ? (
                <path
                  d="M16 9.5l5 5M21 9.5l-5 5"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                />
              ) : (
                <path
                  d="M15.5 9a4 4 0 010 6M18 6.5a7.5 7.5 0 010 11"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                />
              )}
            </svg>
          </button>

          <button
            type="button"
            onClick={toggle}
            className="flex h-10 w-10 items-center justify-center bg-white text-bg transition hover:bg-neutral-200"
            aria-label={playing ? "Pause" : "Play"}
          >
            {playing ? (
              <span className="flex gap-[3px]" aria-hidden>
                <span className="h-3 w-[2px] bg-bg" />
                <span className="h-3 w-[2px] bg-bg" />
              </span>
            ) : (
              <span
                className="ml-0.5 h-0 w-0 border-y-[5px] border-l-[8px] border-y-transparent border-l-bg"
                aria-hidden
              />
            )}
          </button>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
