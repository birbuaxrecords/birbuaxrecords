"use client";

import { useEffect, useRef, useState } from "react";

export function CopyButton({ value, label }: { value: string; label: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  const timer = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timer.current != null) window.clearTimeout(timer.current);
    },
    [],
  );

  const copy = async () => {
    let next: "copied" | "failed" = "copied";
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      next = "failed";
    }
    setState(next);
    if (timer.current != null) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState("idle"), 1800);
  };

  return (
    <span className="inline-flex shrink-0 items-center">
      <button
        type="button"
        onClick={copy}
        aria-label={`Copy ${label}`}
        className="rounded-full border border-line px-3 py-1 text-[10px] uppercase tracking-[0.2em] text-ink-muted transition hover:border-ink-muted hover:text-ink"
      >
        {state === "copied"
          ? "Copied"
          : state === "failed"
            ? "Select it"
            : "Copy"}
      </button>
      <span role="status" className="sr-only">
        {state === "copied"
          ? `${label} copied`
          : state === "failed"
            ? "Copy failed, select the text instead"
            : ""}
      </span>
    </span>
  );
}
