import type { SubmissionStatus } from "@/lib/submission-types";

export const buttonClass =
  "inline-flex items-center justify-center rounded-md border border-white/25 px-4 py-2.5 text-sm text-ink transition hover:border-white/50 hover:bg-white/[0.06] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

export const primaryButtonClass =
  "inline-flex items-center justify-center rounded-md bg-white px-5 py-3 text-sm font-medium text-black transition hover:bg-neutral-200 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white";

export const statusLabel: Record<SubmissionStatus, string> = {
  new: "New",
  reviewed: "Reviewed",
  archived: "Archived",
};

export const statusBadgeClass: Record<SubmissionStatus, string> = {
  new: "border-white bg-white text-black",
  reviewed: "border-white/40 text-ink",
  archived: "border-white/20 text-ink-muted",
};

export function formatDate(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Africa/Addis_Ababa",
  });
}
