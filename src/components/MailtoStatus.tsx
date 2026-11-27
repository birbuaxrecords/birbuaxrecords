"use client";

import { useCallback, useRef, useState } from "react";
import { CopyButton } from "@/components/CopyButton";

/**
 * Some email apps (notably on Windows) fail or cut off mailto links longer
 * than about 2,000 characters. Amharic text grows ~9x when URL-encoded, so a
 * few hundred characters can be enough to cross it.
 */
const MAX_MAILTO_LENGTH = 1800;

type Result =
  | { kind: "opened" }
  | { kind: "too-long"; to: string; subject: string; body: string };

/** Opens the visitor's email app, or falls back to copy-and-send when too long. */
export function useMailto() {
  const [result, setResult] = useState<Result | null>(null);
  const timer = useRef<number | null>(null);

  const send = useCallback((to: string, subject: string, body: string) => {
    const crlf = body.replace(/\r?\n/g, "\r\n");
    const href = `mailto:${to}?subject=${encodeURIComponent(
      subject,
    )}&body=${encodeURIComponent(crlf)}`;
    const next: Result =
      href.length > MAX_MAILTO_LENGTH
        ? { kind: "too-long", to, subject, body }
        : { kind: "opened" };
    if (next.kind === "opened") window.location.href = href;

    // Clear then set, so a repeat submit is announced again.
    setResult(null);
    if (timer.current != null) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setResult(next), 60);
  }, []);

  return { result, send };
}

export function MailtoStatus({
  result,
  to,
  openedText,
}: {
  result: Result | null;
  to: string;
  openedText: string;
}) {
  const message =
    result?.kind === "opened"
      ? `${openedText} If nothing opened, email us at ${to}.`
      : result?.kind === "too-long"
        ? `Your message is too long to open in your email app. Copy it below and email it to ${to}.`
        : "";

  return (
    <div className="space-y-3">
      {/* One live region that stays mounted; only its text changes. */}
      <p aria-live="polite" className="text-sm text-ink-muted">
        {message}
      </p>
      {result ? (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <a href={`mailto:${to}`} className="text-ink underline">
            {to}
          </a>
          <CopyButton value={to} label={to} />
          {result.kind === "too-long" ? (
            <CopyButton
              value={`Subject: ${result.subject}\n\n${result.body}`}
              label="your message"
            />
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
