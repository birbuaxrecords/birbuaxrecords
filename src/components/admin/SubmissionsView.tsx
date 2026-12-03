import Link from "next/link";
import { ExternalIcon } from "@/components/admin/icons";
import {
  EmptyState,
  ErrorNote,
  Pagination,
  StatusBadge,
  StatusTabs,
} from "@/components/admin/parts";
import {
  firstLine,
  focusRing,
  formatDay,
  safeUrl,
} from "@/components/admin/ui";
import { audioLabel } from "@/lib/demo-upload-client";
import type { SubmissionCounts } from "@/lib/admin-types";
import { requireAdmin } from "@/lib/auth";
import { getSubmissionCounts, listSubmissionPage } from "@/lib/submissions";
import {
  SUBMISSION_STATUSES,
  type Submission,
  type SubmissionKind,
  type SubmissionStatus,
} from "@/lib/submission-types";

export type SearchParams = Promise<{
  [key: string]: string | string[] | undefined;
}>;

function first(v: string | string[] | undefined) {
  return Array.isArray(v) ? v[0] : v;
}

const copy = {
  demo: {
    base: "/admin/demos",
    noun: "demos",
    emptyAll: [
      "No demos yet",
      "Demos sent through the Send your sound page will appear here with the artist, genre and a link to listen.",
    ],
  },
  contact: {
    base: "/admin/messages",
    noun: "messages",
    emptyAll: [
      "No messages yet",
      "Messages sent through the contact page will appear here with the topic and the first line of what they wrote.",
    ],
  },
} as const;

const emptyByStatus: Record<SubmissionStatus, string> = {
  new: "Everything has been looked at. New submissions will show up here until you mark them reviewed.",
  reviewed: "Submissions you mark as reviewed will be listed here.",
  archived: "Submissions you archive will be listed here, out of the way but not deleted.",
};

function DemoRow({ s }: { s: Extract<Submission, { kind: "demo" }> }) {
  const url = safeUrl(s.fields.link);
  return (
    <li className="relative grid items-center gap-x-4 gap-y-1 px-4 py-4 transition hover:bg-white/[0.04] md:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_7.5rem_6.5rem_2.75rem]">
      <div className="min-w-0">
        <Link
          href={`/admin/submissions/${s.id}`}
          className={`block truncate font-semibold after:absolute after:inset-0 ${focusRing} focus-visible:after:outline focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-white focus-visible:outline-none`}
        >
          {s.fields.artist}
        </Link>
        <div className="flex items-center gap-2 text-sm text-ink-muted">
          <p className="min-w-0 truncate">Sent by {s.fields.name}</p>
          {s.fields.audio ? (
            <span className="shrink-0 rounded border border-white/30 px-1.5 py-px text-xs font-semibold uppercase tracking-wide text-ink">
              {audioLabel(s.fields.audio.pathname)}
              <span className="sr-only"> attached</span>
            </span>
          ) : null}
        </div>
      </div>
      <p className="truncate text-sm text-ink-muted">
        {s.fields.genre?.trim() || "No genre given"}
      </p>
      <time dateTime={s.createdAt} className="text-sm text-ink-muted">
        {formatDay(s.createdAt)}
      </time>
      <div>
        <StatusBadge status={s.status} />
      </div>
      <div className="relative z-10 md:justify-self-end">
        {url ? (
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Listen to the demo by ${s.fields.artist} (opens in a new tab)`}
            title="Listen"
            className={`inline-flex h-11 w-11 items-center justify-center rounded-md border border-white/25 transition hover:border-white/60 hover:bg-white/[0.08] ${focusRing}`}
          >
            <ExternalIcon />
          </a>
        ) : null}
      </div>
    </li>
  );
}

function MessageRow({
  s,
}: {
  s: Extract<Submission, { kind: "contact" }>;
}) {
  return (
    <li className="relative grid items-center gap-x-4 gap-y-1 px-4 py-4 transition hover:bg-white/[0.04] md:grid-cols-[minmax(0,1.2fr)_minmax(0,2fr)_7.5rem_6.5rem]">
      <div className="min-w-0">
        <Link
          href={`/admin/submissions/${s.id}`}
          className={`block truncate font-semibold after:absolute after:inset-0 ${focusRing} focus-visible:after:outline focus-visible:after:outline-2 focus-visible:after:-outline-offset-2 focus-visible:after:outline-white focus-visible:outline-none`}
        >
          {s.fields.name}
        </Link>
        <p className="truncate text-sm text-ink-muted">{s.fields.topic}</p>
      </div>
      <p className="line-clamp-2 text-sm text-ink-muted">
        {firstLine(s.fields.message)}
      </p>
      <time dateTime={s.createdAt} className="text-sm text-ink-muted">
        {formatDay(s.createdAt)}
      </time>
      <div>
        <StatusBadge status={s.status} />
      </div>
    </li>
  );
}

export function SubmissionRows({ items }: { items: Submission[] }) {
  return (
    <ul className="divide-y divide-white/10 overflow-hidden rounded-lg border border-white/12">
      {items.map((s) =>
        s.kind === "demo" ? (
          <DemoRow key={s.id} s={s} />
        ) : (
          <MessageRow key={s.id} s={s} />
        ),
      )}
    </ul>
  );
}

function tabCounts(
  counts: SubmissionCounts | null,
  kind: SubmissionKind,
): Partial<Record<SubmissionStatus | "all", number>> | null {
  if (!counts) return null;
  return { new: counts[kind].new, all: counts[kind].total };
}

/** Request-time list for one kind. Render inside Suspense. */
export async function SubmissionsView({
  kind,
  searchParams,
}: {
  kind: SubmissionKind;
  searchParams: SearchParams;
}) {
  await requireAdmin();
  const params = await searchParams;
  const rawStatus = first(params.status);
  const status: SubmissionStatus | "all" = SUBMISSION_STATUSES.includes(
    rawStatus as SubmissionStatus,
  )
    ? (rawStatus as SubmissionStatus)
    : "all";
  const rawPage = Number(first(params.page));
  const pageNo =
    Number.isInteger(rawPage) && rawPage >= 1 ? Math.min(rawPage, 1000) : 1;
  const c = copy[kind];

  const hrefFor = (s: SubmissionStatus | "all", p = 1) => {
    const q = new URLSearchParams();
    if (s !== "all") q.set("status", s);
    if (p > 1) q.set("page", String(p));
    const qs = q.toString();
    return qs ? `${c.base}?${qs}` : c.base;
  };

  let data;
  try {
    data = await listSubmissionPage({
      kind,
      status: status === "all" ? undefined : status,
      page: pageNo,
    });
  } catch {
    return (
      <ErrorNote>
        Could not load {c.noun}. Refresh the page to try again.
      </ErrorNote>
    );
  }
  const counts = await getSubmissionCounts().catch(() => null);

  return (
    <>
      <StatusTabs
        current={status}
        hrefFor={(s) => hrefFor(s)}
        counts={tabCounts(counts, kind)}
        truncated={counts?.truncated ?? data.truncated}
      />
      {data.items.length === 0 ? (
        status === "all" || (data.empty && pageNo === 1) ? (
          <EmptyState title={c.emptyAll[0]}>{c.emptyAll[1]}</EmptyState>
        ) : pageNo > 1 ? (
          <EmptyState title="Nothing on this page">
            This page is past the end of the list.{" "}
            <Link href={hrefFor(status)} className="underline underline-offset-4">
              Go back to the first page
            </Link>
            .
          </EmptyState>
        ) : (
          <EmptyState title={`No ${status} ${c.noun}`}>
            {emptyByStatus[status]}
          </EmptyState>
        )
      ) : (
        <SubmissionRows items={data.items} />
      )}
      <Pagination
        page={data.page}
        hasNext={data.hasNext}
        hrefFor={(p) => hrefFor(status, p)}
      />
    </>
  );
}
