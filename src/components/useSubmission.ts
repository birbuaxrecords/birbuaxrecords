"use client";

import { useCallback, useState } from "react";
import type {
  SubmissionKind,
  SubmissionRequest,
  SubmissionResponse,
} from "@/lib/submission-types";

export type SubmissionState =
  | { kind: "idle" }
  | { kind: "submitting" }
  | { kind: "success" }
  /** Rejected by the server (400/413): the visitor should fix and resend. */
  | { kind: "error"; message: string }
  /** Server unreachable, rate limited or failing: use the email fallback. */
  | { kind: "fallback" };

/**
 * Posts a form to /api/submissions. `honeypot` is the value of the hidden
 * "website" input. Resolves to the final state so callers can reset the form
 * on success or open the mailto fallback.
 */
export function useSubmission(kind: SubmissionKind) {
  const [state, setState] = useState<SubmissionState>({ kind: "idle" });

  const submit = useCallback(
    async (
      fields: Record<string, string>,
      honeypot: string,
    ): Promise<SubmissionState> => {
      setState({ kind: "submitting" });
      let next: SubmissionState;
      try {
        const body: SubmissionRequest = { kind, fields, website: honeypot };
        const res = await fetch("/api/submissions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        let data: SubmissionResponse | null = null;
        try {
          data = (await res.json()) as SubmissionResponse;
        } catch {
          data = null;
        }
        if (res.ok && data?.ok) {
          next = { kind: "success" };
        } else if (res.status === 400 || res.status === 413) {
          next = {
            kind: "error",
            message:
              data && !data.ok && data.error
                ? data.error
                : "Something in the form could not be accepted. Please check it and try again.",
          };
        } else {
          next = { kind: "fallback" };
        }
      } catch {
        next = { kind: "fallback" };
      }
      setState(next);
      return next;
    },
    [kind],
  );

  const reset = useCallback(() => setState({ kind: "idle" }), []);

  return { state, submit, reset };
}
