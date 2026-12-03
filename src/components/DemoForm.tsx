"use client";

import type { FormEvent } from "react";
import { MailtoStatus, useMailto } from "@/components/MailtoStatus";
import { Honeypot, SubmissionStatus } from "@/components/SubmissionStatus";
import { useSubmission } from "@/components/useSubmission";
import { contact } from "@/data/site";

const inputClass =
  "w-full rounded-md border border-white/25 bg-white/[0.04] px-4 py-3 text-base text-ink outline-none transition placeholder:text-white/35 hover:border-white/40 focus:border-white focus:bg-white/[0.07]";

type FieldProps = {
  id: string;
  label: string;
  required?: boolean;
  type?: string;
  placeholder?: string;
  autoComplete?: string;
  inputMode?: "url" | "text";
  multiline?: boolean;
  maxLength?: number;
  hint?: string;
  wide?: boolean;
};

function Field({
  id,
  label,
  required,
  type = "text",
  placeholder,
  autoComplete,
  inputMode,
  multiline,
  maxLength,
  hint,
  wide,
}: FieldProps) {
  const hintId = hint ? `${id}-hint` : undefined;
  const common = {
    id,
    name: id,
    required,
    placeholder,
    maxLength,
    "aria-describedby": hintId,
  };
  return (
    <div className={wide ? "sm:col-span-2" : undefined}>
      <label htmlFor={id} className="mb-2 block text-sm text-ink">
        {label}
        {required ? <span className="text-ink-muted"> *</span> : null}
      </label>
      {multiline ? (
        <textarea rows={4} className={`${inputClass} resize-y`} {...common} />
      ) : (
        <input
          type={type}
          inputMode={inputMode}
          autoComplete={autoComplete}
          className={inputClass}
          {...common}
        />
      )}
      {hint ? (
        <p id={hintId} className="mt-2 text-xs text-ink-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

/** Accept "soundcloud.com/..." as well as full URLs. */
function withScheme(link: string) {
  return link && !/^[a-z]+:\/\//i.test(link) ? `https://${link}` : link;
}

/**
 * Posts the demo to /api/submissions. If the server cannot take it (network
 * failure, rate limit, storage error) the visitor's email app is opened with
 * the submission filled in instead. Email cannot carry uploads, so music is
 * shared as a link.
 */
export function DemoForm() {
  const { result, send } = useMailto();
  const { state, submit } = useSubmission("demo");
  const to = contact.emails[0];
  const submitting = state.kind === "submitting";

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    const form = event.currentTarget;
    const d = new FormData(form);
    const get = (k: string) => String(d.get(k) || "").trim();
    const fields: Record<string, string> = {
      name: get("name"),
      email: get("email"),
      phone: get("phone"),
      artist: get("artist"),
      genre: get("genre"),
      link: withScheme(get("link")),
      socials: get("socials"),
      story: get("story"),
    };
    const outcome = await submit(fields, get("website"));
    if (outcome.kind === "success") {
      form.reset();
    } else if (outcome.kind === "fallback") {
      const lines: [string, string][] = [
        ["Full name", fields.name],
        ["Email", fields.email],
        ["Phone", fields.phone],
        ["Artist / band", fields.artist],
        ["Genre or style", fields.genre],
        ["Demo link", fields.link],
        ["Social links", fields.socials],
        ["About the track", fields.story],
      ];
      const body = lines
        .filter(([, v]) => v)
        .map(([k, v]) => (v.includes("\n") ? `${k}:\n${v}` : `${k}: ${v}`))
        .join("\n\n");
      send(to, `Demo: ${fields.artist || fields.name}`, body);
    }
  };

  return (
    <form onSubmit={onSubmit} className="space-y-8">
      <Honeypot />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="name" label="Full name" required autoComplete="name" />
        <Field id="artist" label="Artist or band name" required />
        <Field
          id="email"
          label="Email"
          type="email"
          required
          autoComplete="email"
        />
        <Field
          id="phone"
          label="Phone"
          type="tel"
          required
          autoComplete="tel"
        />
        <Field
          id="genre"
          label="Genre or style"
          required
          placeholder="Ethio-jazz, experimental folk..."
        />
        <Field
          id="socials"
          label="Social links"
          placeholder="Instagram, YouTube..."
        />
        <Field
          id="link"
          label="Link to your demo"
          required
          inputMode="url"
          placeholder="soundcloud.com/your-track"
          hint="SoundCloud, Google Drive, Dropbox or YouTube. Make sure anyone with the link can open it."
          wide
        />
        <Field
          id="story"
          label="About the track"
          multiline
          maxLength={600}
          placeholder="The story behind it, where it was recorded, who is on it."
          wide
        />
      </div>

      <div className="space-y-4">
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex w-full items-center justify-center rounded-md bg-white px-6 py-3.5 text-sm font-medium text-black transition hover:bg-neutral-200 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:w-auto"
        >
          {submitting ? "Sending..." : "Send Demo"}
        </button>
        <SubmissionStatus
          state={state}
          successText="Thanks, your demo is in. We listen to every submission and will reach out if it is a fit."
        />
        {state.kind === "fallback" ? (
          <MailtoStatus
            result={result}
            to={to}
            openedText="Your email app should now be open with your demo details. Press send there to finish."
          />
        ) : null}
      </div>
    </form>
  );
}
