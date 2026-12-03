"use client";

import { deleteSubmissionAction } from "@/app/admin/actions";
import { ConfirmDelete } from "@/components/admin/ConfirmDelete";

export function DeleteButton({
  id,
  redirectTo,
}: {
  id: string;
  redirectTo: string;
}) {
  return (
    <ConfirmDelete
      action={() => deleteSubmissionAction(id)}
      label="Delete"
      warning="This permanently removes the submission."
      failure="Could not delete this submission. Try again."
      redirectTo={redirectTo}
    />
  );
}
