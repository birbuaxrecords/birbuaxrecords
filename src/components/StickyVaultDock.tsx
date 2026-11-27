"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { useVaultAudio } from "@/components/VaultAudio";

export function StickyVaultDock() {
  const { playing, volume, muted, toggle, setVolumeLevel, wake } =
    useVaultAudio();
  const [visible, setVisible] = useState(false);
  const level = muted ? 0 : volume;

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
          <div
            className="relative h-24 w-10 cursor-ns-resize touch-none select-none"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              const rect = e.currentTarget.getBoundingClientRect();
              // Top = full volume, bottom = mute
              const next = 1 - (e.clientY - rect.top) / rect.height;
              setVolumeLevel(Math.min(1, Math.max(0, next)));
            }}
            onPointerMove={(e) => {
              if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
              const rect = e.currentTarget.getBoundingClientRect();
              const next = 1 - (e.clientY - rect.top) / rect.height;
              setVolumeLevel(Math.min(1, Math.max(0, next)));
            }}
            onPointerUp={wake}
            onClick={wake}
            onTouchEnd={wake}
            role="slider"
            aria-label="Volume"
            aria-orientation="vertical"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(level * 100)}
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === "ArrowUp" || e.key === "ArrowRight") {
                setVolumeLevel(Math.min(1, volume + 0.05), false);
              }
              if (e.key === "ArrowDown" || e.key === "ArrowLeft") {
                setVolumeLevel(Math.max(0, volume - 0.05));
              }
            }}
          >
            <div className="absolute left-1/2 top-0 bottom-0 w-px -translate-x-1/2 bg-white/25" />
            <div
              className="absolute bottom-0 left-1/2 w-px -translate-x-1/2 bg-white"
              style={{ height: `${level * 100}%` }}
            />
            <span
              className="absolute left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-white"
              style={{ bottom: `calc(${level * 100}% - 4px)` }}
            />
          </div>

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
