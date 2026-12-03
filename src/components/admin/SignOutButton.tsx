"use client";

import { useFormStatus } from "react-dom";
import { logoutAction } from "@/app/admin/actions";
import { buttonClass } from "@/components/admin/ui";
import { Spinner } from "@/components/admin/Spinner";

function Button() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={`${buttonClass} w-full`}>
      {pending ? <Spinner /> : null}
      {pending ? "Signing out" : "Sign out"}
    </button>
  );
}

export function SignOutButton() {
  return (
    <form action={logoutAction}>
      <Button />
    </form>
  );
}
