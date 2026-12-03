"use client";

import { useActionState } from "react";
import { loginAction } from "@/app/admin/actions";
import { Field } from "@/components/admin/Field";
import { ErrorNote } from "@/components/admin/parts";
import { Spinner } from "@/components/admin/Spinner";
import { primaryButtonClass } from "@/components/admin/ui";
import type { FormActionState } from "@/lib/admin-types";

export function LoginForm() {
  const [state, formAction, pending] = useActionState<
    FormActionState,
    FormData
  >(loginAction, null);
  const error = state && !state.ok ? state.error : null;
  const fe = state && !state.ok ? state.fieldErrors : undefined;

  return (
    <form action={formAction} className="space-y-5">
      <Field
        id="login"
        label="Email (or admin)"
        type="text"
        required
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        error={fe?.login}
      />
      <Field
        id="password"
        label="Password"
        type="password"
        required
        autoComplete="current-password"
        error={fe?.password}
      />
      {error ? <ErrorNote>{error}</ErrorNote> : null}
      <button
        type="submit"
        disabled={pending}
        className={`${primaryButtonClass} w-full`}
      >
        {pending ? <Spinner /> : null}
        {pending ? "Signing in" : "Sign in"}
      </button>
    </form>
  );
}
