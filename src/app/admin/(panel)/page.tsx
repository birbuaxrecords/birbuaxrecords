import Link from "next/link";
import { Suspense } from "react";
import {
  BlockSkeleton,
  EmptyState,
  ErrorNote,
  PageHeader,
} from "@/components/admin/parts";
import { SubmissionRows } from "@/components/admin/SubmissionsView";
import { focusRing, formatCount } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { getSubmissionCounts, listSubmissionPage } from "@/lib/submissions";

export const metadata = { title: "Overview" };

export default function OverviewPage() {
  return (
    <>
      <PageHeader
        title="Overview"
        description="What has come in since you last looked, and the latest of each."
      />
      <Suspense fallback={<BlockSkeleton />}>
        <Overview />
      </Suspense>
    </>
  );
}

function Stat({
  label,
  value,
  note,
  href,
}: {
  label: string;
  value: string;
  note: string;
  href: string;
}) {
  return (
    <Link
      href={href}
      className={`block rounded-lg border border-white/12 bg-white/[0.025] p-5 transition hover:border-white/35 ${focusRing}`}
    >
      <p className="text-sm text-ink-muted">{label}</p>
      <p className="mt-2 text-5xl font-bold tracking-tight tabular-nums">
        {value}
      </p>
      <p className="mt-2 text-sm text-ink-muted">{note}</p>
    </Link>
  );
}

async function Overview() {
  await requireAdmin();
  let counts, demos, messages;
  try {
    [counts, demos, messages] = await Promise.all([
      getSubmissionCounts(),
      listSubmissionPage({ kind: "demo", page: 1 }),
      listSubmissionPage({ kind: "contact", page: 1 }),
    ]);
  } catch {
    return (
      <ErrorNote>Could not load the overview. Refresh the page to try again.</ErrorNote>
    );
  }
  const t = counts.truncated;

  return (
    <div className="space-y-12">
      <div className="grid gap-4 sm:grid-cols-2">
        <Stat
          label="New demos"
          value={formatCount(counts.demo.new, t)}
          note={`${formatCount(counts.demo.total, t)} in total`}
          href="/admin/demos?status=new"
        />
        <Stat
          label="New messages"
          value={formatCount(counts.contact.new, t)}
          note={`${formatCount(counts.contact.total, t)} in total`}
          href="/admin/messages?status=new"
        />
      </div>

      <Recent
        title="Latest demos"
        all="/admin/demos"
        allLabel="View all demos"
        items={demos.items.slice(0, 5)}
        empty={[
          "No demos yet",
          "Demos sent through the Send your sound page will appear here.",
        ]}
      />
      <Recent
        title="Latest messages"
        all="/admin/messages"
        allLabel="View all messages"
        items={messages.items.slice(0, 5)}
        empty={[
          "No messages yet",
          "Messages sent through the contact page will appear here.",
        ]}
      />
    </div>
  );
}

function Recent({
  title,
  all,
  allLabel,
  items,
  empty,
}: {
  title: string;
  all: string;
  allLabel: string;
  items: Parameters<typeof SubmissionRows>[0]["items"];
  empty: [string, string];
}) {
  return (
    <section aria-label={title}>
      <div className="mb-4 flex items-baseline justify-between gap-4">
        <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
        <Link
          href={all}
          className={`inline-flex min-h-11 items-center rounded-sm text-sm text-ink-muted underline underline-offset-4 hover:text-ink ${focusRing}`}
        >
          {allLabel}
        </Link>
      </div>
      {items.length === 0 ? (
        <EmptyState title={empty[0]}>{empty[1]}</EmptyState>
      ) : (
        <SubmissionRows items={items} />
      )}
    </section>
  );
}
