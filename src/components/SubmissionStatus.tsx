import type { SubmissionState } from "@/components/useSubmission";

/** Success and error messages for a form; one live region that stays mounted. */
export function SubmissionStatus({
  state,
  successText,
}: {
  state: SubmissionState;
  successText: string;
}) {
  const isError = state.kind === "error";
  const message =
    state.kind === "success"
      ? successText
      : state.kind === "error"
        ? state.message
        : state.kind === "fallback"
          ? "We could not send this online just now. Use the email option below instead."
          : "";
  return (
    <p
      role={isError ? "alert" : "status"}
      aria-live={isError ? "assertive" : "polite"}
      className={`text-sm ${
        state.kind === "success"
          ? "rounded-md border border-white/25 bg-white/[0.06] px-4 py-3 text-ink"
          : isError
            ? "rounded-md border border-red-400/50 bg-red-500/10 px-4 py-3 text-red-200"
            : "text-ink-muted"
      }`}
    >
      {message}
    </p>
  );
}

/** Hidden spam trap. Real visitors never see or tab to it. */
export function Honeypot() {
  return (
    <div aria-hidden="true" className="sr-only">
      <label>
        Leave this field empty
        <input type="text" name="website" tabIndex={-1} autoComplete="off" />
      </label>
    </div>
  );
}
