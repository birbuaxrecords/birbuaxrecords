"use client";

import { useEffect, useId, useRef } from "react";
import { MASENQO_DURATION, mountMasenqo } from "@/components/masenqoEngine";

type MasenqoLogoProps = {
  className?: string;
  size?: number;
  /** Change to replay the animation */
  replayKey?: string | number;
  /** Artwork colour (transparent background). Default white. */
  color?: string;
  /** Keep the slow breathing glow after the mark forms. Default true. */
  idle?: boolean;
  /** Playback speed. 2 forms the mark in half the time. Default 1. */
  speed?: number;
  onComplete?: () => void;
};

/**
 * Birbaux mark as a masenqo performance:
 * peg + string → bow sweep → vibration + diamond sound-waves →
 * body traced → resonance fills the body → string sinks into the slot.
 * Engine: ./masenqoEngine.ts (same code renders the video exports).
 */
export function MasenqoLogo({
  className,
  size = 140,
  replayKey = 0,
  color = "#ffffff",
  idle = true,
  speed = 1,
  onComplete,
}: MasenqoLogoProps) {
  const ref = useRef<SVGSVGElement>(null);
  const uid = `bbx${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const done = useRef(onComplete);
  useEffect(() => {
    done.current = onComplete;
  }, [onComplete]);

  useEffect(() => {
    const svg = ref.current;
    if (!svg) return;
    const inst = mountMasenqo(svg, { color, uid });

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      inst.render(MASENQO_DURATION + 0.6);
      done.current?.();
      return () => inst.destroy();
    }

    let raf = 0;
    let fired = false;
    const start = performance.now();
    const tick = (now: number) => {
      const t = ((now - start) / 1000) * speed;
      inst.render(t);
      if (!fired && t >= MASENQO_DURATION) {
        fired = true;
        done.current?.();
        if (!idle) return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      inst.destroy();
    };
  }, [replayKey, color, idle, uid, speed]);

  return (
    <svg
      ref={ref}
      className={className}
      width={size}
      height={size}
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Birbaux Records"
      style={{ overflow: "visible" }}
    />
  );
}
