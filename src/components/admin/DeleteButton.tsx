"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteSubmissionAction } from "@/app/admin/actions";
import { buttonClass } from "@/components/admin/ui";

/** Two-step delete: the first press arms it, the second confirms. */
export function DeleteButton({ id }: { id: string }) {
  const router = useRouter();
  const [armed, setArmed] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const remove = () => {
    setError(null);
    startTransition(async () => {
      try {
        const result = await deleteSubmissionAction(id);
        if (result.ok) {
          router.push("/admin");
          router.refresh();
        } else {
          setError(result.error);
          setArmed(false);
        }
      } catch {
        setError("Could not delete this submission. Try again.");
        setArmed(false);
      }
    });
  };

  return (
    <div>
      {armed ? (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={pending}
            onClick={remove}
            className="inline-flex items-center justify-center rounded-md bg-red-300 px-4 py-2.5 text-sm font-medium text-black transition hover:bg-red-200 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            {pending ? "Deleting..." : "Confirm delete"}
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => setArmed(false)}
            className={buttonClass}
          >
            Cancel
          </button>
          <span className="text-sm text-ink-muted">
            This permanently removes the submission.
          </span>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setArmed(true)}
          className={`${buttonClass} border-red-400/50 text-red-200 hover:border-red-300`}
        >
          Delete
        </button>
      )}
      <p role="alert" className="mt-3 text-sm text-red-200">
        {error}
      </p>
    </div>
  );
}
