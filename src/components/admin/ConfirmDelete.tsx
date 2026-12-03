"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Spinner } from "@/components/admin/Spinner";
import {
  buttonClass,
  dangerButtonClass,
  dangerSolidButtonClass,
} from "@/components/admin/ui";
import type { ActionResult } from "@/lib/submission-types";

/** Two-step delete: the first press arms it, the second confirms. */
export function ConfirmDelete({
  action,
  label = "Delete",
  warning,
  failure = "Could not delete. Try again.",
  redirectTo,
}: {
  action: () => Promise<ActionResult>;
  label?: string;
  warning: string;
  failure?: string;
  redirectTo?: string;
}) {
  const router = useRouter();
  const [armed, setArmed] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const remove = () => {
    setError(null);
    startTransition(async () => {
      try {
        const result = await action();
        if (result.ok) {
          if (redirectTo) router.push(redirectTo);
          router.refresh();
        } else {
          setError(result.error);
          setArmed(false);
        }
      } catch {
        setError(failure);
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
            className={dangerSolidButtonClass}
          >
            {pending ? <Spinner /> : null}
            {pending ? "Deleting" : `Confirm ${label.toLowerCase()}`}
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => setArmed(false)}
            className={buttonClass}
          >
            Cancel
          </button>
          <span className="basis-full text-sm text-ink-muted">{warning}</span>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setArmed(true)}
          className={dangerButtonClass}
        >
          {label}
        </button>
      )}
      <p role="alert" className="mt-2 text-sm text-red-200">
        {error}
      </p>
    </div>
  );
}
