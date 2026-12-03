import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DeleteButton } from "@/components/admin/DeleteButton";
import { StatusButtons } from "@/components/admin/StatusButtons";
import {
  formatDate,
  statusBadgeClass,
  statusLabel,
} from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { getSubmission, isValidEmail } from "@/lib/submissions";

const demoLabels: [string, string][] = [
  ["name", "Full name"],
  ["artist", "Artist or band name"],
  ["email", "Email"],
  ["phone", "Phone"],
  ["genre", "Genre or style"],
  ["link", "Link to the demo"],
  ["socials", "Social links"],
  ["story", "About the track"],
];

const contactLabels: [string, string][] = [
  ["name", "Name"],
  ["email", "Email"],
  ["phone", "Phone"],
  ["topic", "Topic"],
  ["message", "Message"],
];

const backClass =
  "text-sm text-ink-muted underline underline-offset-4 hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white";
const linkClass =
  "break-all text-ink underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white";

/** Only http(s) URLs become links, so a pasted javascript: URL stays text. */
function safeUrl(value: string) {
  try {
    const u = new URL(
      /^[a-z][a-z0-9+.-]*:/i.test(value) ? value : `https://${value}`,
    );
    return u.protocol === "http:" || u.protocol === "https:" ? u.href : null;
  } catch {
    return null;
  }
}

export default function SubmissionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<p className="text-ink-muted">Loading...</p>}>
      <Detail params={params} />
    </Suspense>
  );
}

async function Detail({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const s = await getSubmission(id);
  if (!s) notFound();

  const labels = s.kind === "demo" ? demoLabels : contactLabels;
  const fields = s.fields as Record<string, string | undefined>;
  const title = s.kind === "demo" ? s.fields.artist : s.fields.name;

  return (
    <>
      <Link href="/admin" className={backClass}>
        Back to submissions
      </Link>

      <header className="mb-8 mt-6">
        <p className="mb-2 text-xs uppercase tracking-[0.25em] text-ink-muted">
          {s.kind === "demo" ? "Demo" : "Message"}
        </p>
        <h1 className="break-words text-3xl font-bold tracking-tight">
          {title}
        </h1>
        <p className="mt-3 flex flex-wrap items-center gap-3 text-sm text-ink-muted">
          <span
            className={`rounded-full border px-2.5 py-0.5 text-xs ${statusBadgeClass[s.status]}`}
          >
            {statusLabel[s.status]}
          </span>
          <time dateTime={s.createdAt}>{formatDate(s.createdAt)}</time>
        </p>
      </header>

      <dl className="divide-y divide-white/10 rounded-md border border-white/15">
        {labels.map(([key, label]) => {
          const value = fields[key]?.trim();
          let content: React.ReactNode;
          if (!value) {
            content = <span className="text-ink-muted">Not provided</span>;
          } else if (key === "email") {
            // Re-check the stored value: only a strictly valid address becomes a link.
            content = isValidEmail(value) ? (
              <a
                href={`mailto:${encodeURIComponent(value)}`}
                className={linkClass}
              >
                {value}
              </a>
            ) : (
              <span className="break-all">{value}</span>
            );
          } else if (key === "link") {
            const url = safeUrl(value);
            content = url ? (
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className={linkClass}
              >
                {value}
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            ) : (
              <span className="break-all">{value}</span>
            );
          } else {
            content = (
              <span className="whitespace-pre-wrap break-words">{value}</span>
            );
          }
          return (
            <div
              key={key}
              className="grid gap-1 px-4 py-4 sm:grid-cols-[12rem_1fr] sm:gap-4"
            >
              <dt className="text-sm text-ink-muted">{label}</dt>
              <dd className="min-w-0 text-ink">{content}</dd>
            </div>
          );
        })}
      </dl>

      <section aria-labelledby="actions" className="mt-10 space-y-6">
        <h2
          id="actions"
          className="text-sm uppercase tracking-[0.25em] text-ink-muted"
        >
          Actions
        </h2>
        <StatusButtons id={s.id} status={s.status} />
        <DeleteButton id={s.id} />
      </section>
    </>
  );
}
