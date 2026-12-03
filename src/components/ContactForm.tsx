"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { MailtoStatus, useMailto } from "@/components/MailtoStatus";
import { Honeypot, SubmissionStatus } from "@/components/SubmissionStatus";
import { useSubmission } from "@/components/useSubmission";
import { contact } from "@/data/site";

const topics = ["Collaboration", "Press", "Other"] as const;
type Topic = (typeof topics)[number];

const inputClass =
  "w-full rounded-md border border-white/25 bg-white/[0.04] px-4 py-3 text-base text-ink outline-none transition placeholder:text-white/35 hover:border-white/40 focus:border-white focus:bg-white/[0.07]";
const labelClass = "mb-2 block text-sm text-ink";
const req = <span className="text-ink-muted"> *</span>;

/**
 * Posts the message to /api/submissions. If the server cannot take it, the
 * visitor's email app is opened with the message filled in instead.
 */
export function ContactForm() {
  const [topic, setTopic] = useState<Topic>("Collaboration");
  const { result, send } = useMailto();
  const { state, submit } = useSubmission("contact");
  const to = contact.emails[0];
  const submitting = state.kind === "submitting";

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const name = String(data.get("name") || "").trim();
    const email = String(data.get("email") || "").trim();
    const phone = String(data.get("phone") || "").trim();
    const message = String(data.get("message") || "").trim();
    const outcome = await submit(
      { name, email, phone, topic, message },
      String(data.get("website") || ""),
    );
    if (outcome.kind === "success") {
      form.reset();
      setTopic("Collaboration");
      return;
    }
    if (outcome.kind !== "fallback") return;
    const subject = `${topic}: ${name}`;
    const body = [
      `Name: ${name}`,
      `Email: ${email}`,
      phone ? `Phone: ${phone}` : null,
      `Topic: ${topic}`,
      "",
      message,
    ]
      .filter((line) => line !== null)
      .join("\n");
    send(to, subject, body);
  };

  return (
    <form onSubmit={onSubmit} className="space-y-7">
      <Honeypot />
      <fieldset>
        <legend className="mb-3 text-sm text-ink">What is it about?</legend>
        <div className="flex flex-wrap gap-2">
          {topics.map((t) => (
            <label key={t} className="cursor-pointer">
              <input
                type="radio"
                name="topic"
                value={t}
                checked={topic === t}
                onChange={() => setTopic(t)}
                className="peer sr-only"
              />
              <span className="inline-block rounded-full border border-white/25 px-4 py-2 text-sm text-ink-muted transition peer-[:not(:checked)]:hover:border-ink-muted peer-[:not(:checked)]:hover:text-ink peer-checked:border-ink peer-checked:bg-ink peer-checked:text-bg peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink">
                {t}
              </span>
            </label>
          ))}
        </div>
        <p className="mt-4 text-sm text-ink-muted">
          Sending a demo?{" "}
          <Link href="/send-your-sound" className="text-ink underline">
            Use the demo form
          </Link>
          .
        </p>
      </fieldset>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="cf-name" className={labelClass}>
            Name{req}
          </label>
          <input
            id="cf-name"
            required
            name="name"
            autoComplete="name"
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="cf-email" className={labelClass}>
            Email{req}
          </label>
          <input
            id="cf-email"
            required
            type="email"
            name="email"
            autoComplete="email"
            className={inputClass}
          />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="cf-phone" className={labelClass}>
            Phone <span className="text-ink-muted">(optional)</span>
          </label>
          <input
            id="cf-phone"
            type="tel"
            name="phone"
            autoComplete="tel"
            className={inputClass}
          />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="cf-message" className={labelClass}>
            Message{req}
          </label>
          <textarea
            id="cf-message"
            required
            name="message"
            rows={5}
            maxLength={1000}
            placeholder="Tell us what you have in mind."
            className={`${inputClass} resize-y`}
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex w-full items-center justify-center rounded-md bg-white px-6 py-3.5 text-sm sm:w-auto font-medium text-black transition hover:bg-neutral-200 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
      >
        {submitting ? "Sending..." : "Send message"}
      </button>

      <SubmissionStatus
        state={state}
        successText="Thanks, your message is in. We will reply by email."
      />
      {state.kind === "fallback" ? (
        <MailtoStatus
          result={result}
          to={to}
          openedText="Your email app should now be open with your message. Press send there to finish."
        />
      ) : null}
    </form>
  );
}
