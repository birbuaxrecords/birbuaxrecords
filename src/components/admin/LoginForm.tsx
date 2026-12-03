"use client";

import { useActionState } from "react";
import { loginAction } from "@/app/admin/actions";
import type { ActionResult } from "@/lib/submission-types";
import { primaryButtonClass } from "@/components/admin/ui";

export function LoginForm() {
  const [state, formAction, pending] = useActionState<
    ActionResult | null,
    FormData
  >(loginAction, null);
  const error = state && !state.ok ? state.error : null;

  return (
    <form action={formAction} className="space-y-5">
      <div>
        <label htmlFor="password" className="mb-2 block text-sm text-ink">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? "login-error" : undefined}
          className="w-full rounded-md border border-white/25 bg-white/[0.04] px-4 py-3 text-base text-ink outline-none transition placeholder:text-white/35 hover:border-white/40 focus:border-white focus:bg-white/[0.07]"
        />
      </div>
      {error ? (
        <p
          id="login-error"
          role="alert"
          className="rounded-md border border-red-400/50 bg-red-500/10 px-4 py-3 text-sm text-red-200"
        >
          {error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className={`${primaryButtonClass} w-full sm:w-auto`}
      >
        {pending ? "Signing in..." : "Sign in"}
      </button>
    </form>
  );
}
