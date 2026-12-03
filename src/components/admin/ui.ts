import type { SubmissionStatus } from "@/lib/submission-types";

const focus =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

export const focusRing = focus;

export const buttonClass = `inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-white/25 px-4 py-2 text-sm font-medium text-ink transition hover:border-white/55 hover:bg-white/[0.06] disabled:cursor-not-allowed disabled:opacity-50 ${focus}`;

export const primaryButtonClass = `inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-white px-5 py-2 text-sm font-semibold text-black transition hover:bg-neutral-200 disabled:cursor-not-allowed disabled:opacity-60 ${focus}`;

export const dangerButtonClass = `inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-red-400/50 px-4 py-2 text-sm font-medium text-red-200 transition hover:border-red-300 hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-50 ${focus}`;

export const dangerSolidButtonClass = `inline-flex min-h-11 items-center justify-center gap-2 rounded-md bg-red-300 px-4 py-2 text-sm font-semibold text-black transition hover:bg-red-200 disabled:cursor-not-allowed disabled:opacity-60 ${focus}`;

export const inputClass =
  "block min-h-11 w-full rounded-md border border-white/25 bg-white/[0.04] px-3.5 py-2.5 text-base text-ink outline-none transition placeholder:text-white/40 hover:border-white/40 focus:border-white focus:bg-white/[0.07] focus-visible:ring-2 focus-visible:ring-white/70 disabled:cursor-not-allowed disabled:opacity-50 aria-[invalid=true]:border-red-300";

export const linkClass = `break-words text-ink underline decoration-white/40 underline-offset-4 transition hover:decoration-white ${focus}`;

export const panelClass = "rounded-lg border border-white/12 bg-white/[0.025]";

export const statusLabel: Record<SubmissionStatus, string> = {
  new: "New",
  reviewed: "Reviewed",
  archived: "Archived",
};

/** All pairs keep at least 7:1 contrast on the #050505 background. */
export const statusBadgeClass: Record<SubmissionStatus, string> = {
  new: "border-white bg-white text-black",
  reviewed: "border-emerald-300/50 bg-emerald-300/10 text-emerald-200",
  archived: "border-white/25 text-ink-muted",
};

const dateOpts = { timeZone: "Africa/Addis_Ababa" } as const;

export function formatDate(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    ...dateOpts,
  });
}

export function formatDay(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-GB", { dateStyle: "medium", ...dateOpts });
}

/** Only http(s) URLs become links, so a pasted javascript: URL stays text. */
export function safeUrl(value: string | undefined) {
  if (!value) return null;
  try {
    const u = new URL(
      /^[a-z][a-z0-9+.-]*:/i.test(value) ? value : `https://${value}`,
    );
    return u.protocol === "http:" || u.protocol === "https:" ? u.href : null;
  } catch {
    return null;
  }
}

/** Digits and a leading plus only, so a stored value cannot inject into the tel: URI. */
export function safeTel(value: string | undefined) {
  if (!value) return null;
  const cleaned = value.replace(/[\s().-]/g, "");
  return /^\+?\d{5,20}$/.test(cleaned) ? cleaned : null;
}

/** First non-empty line, trimmed to a short preview. */
export function firstLine(text: string, max = 140) {
  const line = text.split(/\r?\n/).find((l) => l.trim()) ?? "";
  const t = line.trim();
  return t.length > max ? `${t.slice(0, max - 1).trimEnd()}...` : t;
}

export function formatCount(n: number, truncated: boolean) {
  return `${n}${truncated ? "+" : ""}`;
}
