import Link from "next/link";
import { Suspense } from "react";
import { LogoutButton } from "@/components/admin/LogoutButton";
import {
  formatDate,
  statusBadgeClass,
  statusLabel,
} from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { listSubmissionPage, type SubmissionPage } from "@/lib/submissions";
import {
  SUBMISSION_STATUSES,
  type SubmissionKind,
  type SubmissionStatus,
} from "@/lib/submission-types";

type SearchParams = Promise<{ [key: string]: string | string[] | undefined }>;

const kindTabs: { value: SubmissionKind | "all"; label: string }[] = [
  { value: "all", label: "All" },
  { value: "demo", label: "Demos" },
  { value: "contact", label: "Messages" },
];

function first(v: string | string[] | undefined) {
  return Array.isArray(v) ? v[0] : v;
}

function href(kind: string, status: string, page = 1) {
  const q = new URLSearchParams();
  if (kind !== "all") q.set("kind", kind);
  if (status !== "all") q.set("status", status);
  if (page > 1) q.set("page", String(page));
  const s = q.toString();
  return s ? `/admin?${s}` : "/admin";
}

const pillBase =
  "inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";
const pillOn = "border-ink bg-ink text-bg";
const pillOff =
  "border-white/25 text-ink-muted hover:border-ink-muted hover:text-ink";

export default function AdminPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <>
      <div className="mb-8 flex items-center justify-between gap-4">
        <h1 className="text-3xl font-bold tracking-tight">Submissions</h1>
        <LogoutButton />
      </div>
      <Suspense
        fallback={<p className="text-ink-muted">Loading submissions...</p>}
      >
        <Inbox searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Inbox({ searchParams }: { searchParams: SearchParams }) {
  await requireAdmin();
  const params = await searchParams;
  const rawKind = first(params.kind);
  const rawStatus = first(params.status);
  const kind: SubmissionKind | "all" =
    rawKind === "demo" || rawKind === "contact" ? rawKind : "all";
  const status: SubmissionStatus | "all" = SUBMISSION_STATUSES.includes(
    rawStatus as SubmissionStatus,
  )
    ? (rawStatus as SubmissionStatus)
    : "all";

  const rawPage = Number(first(params.page));
  const pageNo =
    Number.isInteger(rawPage) && rawPage >= 1 ? Math.min(rawPage, 1000) : 1;

  let data: SubmissionPage;
  try {
    data = await listSubmissionPage({
      kind: kind === "all" ? undefined : kind,
      status: status === "all" ? undefined : status,
      page: pageNo,
    });
  } catch {
    return (
      <p
        role="alert"
        className="rounded-md border border-red-400/50 bg-red-500/10 px-4 py-3 text-sm text-red-200"
      >
        Could not load submissions. Refresh the page to try again.
      </p>
    );
  }

  const rows = data.items;
  const newCount = (k: SubmissionKind | "all") => data.newCounts[k];

  return (
    <>
      <nav aria-label="Type" className="mb-3 flex flex-wrap gap-2">
        {kindTabs.map((t) => {
          const on = t.value === kind;
          const n = newCount(t.value);
          return (
            <Link
              key={t.value}
              href={href(t.value, status)}
              aria-current={on ? "page" : undefined}
              className={`${pillBase} ${on ? pillOn : pillOff}`}
            >
              {t.label}
              {n > 0 ? (
                <span className="text-xs">
                  {n}
                  {data.truncated ? "+" : ""} new
                </span>
              ) : null}
            </Link>
          );
        })}
      </nav>
      <nav aria-label="Status" className="mb-8 flex flex-wrap gap-2">
        {(["all", ...SUBMISSION_STATUSES] as const).map((s) => {
          const on = s === status;
          return (
            <Link
              key={s}
              href={href(kind, s)}
              aria-current={on ? "page" : undefined}
              className={`${pillBase} ${on ? pillOn : pillOff}`}
            >
              {s === "all" ? "Any status" : statusLabel[s]}
            </Link>
          );
        })}
      </nav>

      {rows.length === 0 ? (
        <p className="rounded-md border border-white/15 px-4 py-8 text-center text-ink-muted">
          {data.empty
            ? "Nothing has been submitted yet."
            : "No submissions match these filters."}
        </p>
      ) : (
        <ul className="divide-y divide-white/10 rounded-md border border-white/15">
          {rows.map((s) => {
            const title = s.kind === "demo" ? s.fields.artist : s.fields.name;
            const sub =
              s.kind === "demo"
                ? `Demo from ${s.fields.name}`
                : `Message: ${s.fields.topic}`;
            return (
              <li key={s.id}>
                <Link
                  href={`/admin/${s.id}`}
                  className="grid gap-1 px-4 py-4 transition hover:bg-white/[0.05] focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white sm:grid-cols-[1fr_auto] sm:items-center sm:gap-4"
                >
                  <span className="min-w-0">
                    <span className="block truncate font-medium text-ink">
                      {title}
                    </span>
                    <span className="block truncate text-sm text-ink-muted">
                      {sub}
                    </span>
                    <span className="block truncate text-sm text-ink-muted">
                      {s.fields.email}
                    </span>
                  </span>
                  <span className="flex items-center gap-3 text-sm text-ink-muted sm:flex-col sm:items-end sm:gap-1">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs ${statusBadgeClass[s.status]}`}
                    >
                      {statusLabel[s.status]}
                    </span>
                    <time dateTime={s.createdAt}>
                      {formatDate(s.createdAt)}
                    </time>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {data.page > 1 || data.hasNext ? (
        <nav
          aria-label="Pagination"
          className="mt-6 flex items-center justify-between gap-4 text-sm"
        >
          {data.page > 1 ? (
            <Link
              href={href(kind, status, data.page - 1)}
              rel="prev"
              className={`${pillBase} ${pillOff}`}
            >
              Previous
            </Link>
          ) : (
            <span />
          )}
          <span className="text-ink-muted">Page {data.page}</span>
          {data.hasNext ? (
            <Link
              href={href(kind, status, data.page + 1)}
              rel="next"
              className={`${pillBase} ${pillOff}`}
            >
              Next
            </Link>
          ) : (
            <span />
          )}
        </nav>
      ) : null}
    </>
  );
}
