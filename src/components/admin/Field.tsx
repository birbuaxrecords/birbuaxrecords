import { inputClass } from "@/components/admin/ui";

type Props = React.InputHTMLAttributes<HTMLInputElement> & {
  id: string;
  label: string;
  hint?: string;
  error?: string;
};

export function Field({ id, label, hint, error, className, ...rest }: Props) {
  const describedBy =
    [hint ? `${id}-hint` : null, error ? `${id}-error` : null]
      .filter(Boolean)
      .join(" ") || undefined;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        name={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={className ?? inputClass}
        {...rest}
      />
      {hint ? (
        <p id={`${id}-hint`} className="mt-1.5 text-xs text-ink-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-sm text-red-200">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** Announces the result of a form action. Always rendered so screen readers pick up changes. */
export function FormMessage({
  state,
}: {
  state: { ok: true; message?: string } | { ok: false; error: string } | null;
}) {
  const ok = state?.ok === true;
  return (
    <div role={state && !ok ? "alert" : "status"} aria-live={state && !ok ? undefined : "polite"}>
      {state ? (
        <p
          className={`rounded-md border px-4 py-3 text-sm ${
            ok
              ? "border-emerald-300/40 bg-emerald-300/10 text-emerald-200"
              : "border-red-400/50 bg-red-500/10 text-red-200"
          }`}
        >
          {state.ok ? (state.message ?? "Saved.") : state.error}
        </p>
      ) : null}
    </div>
  );
}
