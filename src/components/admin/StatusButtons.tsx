"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { updateStatusAction } from "@/app/admin/actions";
import { Spinner } from "@/components/admin/Spinner";
import { buttonClass, statusLabel } from "@/components/admin/ui";
import {
  SUBMISSION_STATUSES,
  type SubmissionStatus,
} from "@/lib/submission-types";

export function StatusButtons({
  id,
  status,
}: {
  id: string;
  status: SubmissionStatus;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [target, setTarget] = useState<SubmissionStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const change = (next: SubmissionStatus) => {
    setError(null);
    setDone(null);
    setTarget(next);
    startTransition(async () => {
      try {
        const result = await updateStatusAction(id, next);
        if (result.ok) {
          setDone(`Marked as ${statusLabel[next].toLowerCase()}.`);
          router.refresh();
        } else setError(result.error);
      } catch {
        setError("Could not update the status. Try again.");
      }
    });
  };

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {SUBMISSION_STATUSES.filter((s) => s !== status).map((s) => (
          <button
            key={s}
            type="button"
            disabled={pending}
            onClick={() => change(s)}
            className={buttonClass}
          >
            {pending && target === s ? <Spinner /> : null}
            Mark as {statusLabel[s].toLowerCase()}
          </button>
        ))}
      </div>
      <p role="status" className="mt-2 text-sm text-emerald-200">
        {done}
      </p>
      <p role="alert" className="mt-2 text-sm text-red-200">
        {error}
      </p>
    </div>
  );
}
