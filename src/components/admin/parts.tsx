import Link from "next/link";
import {
  formatCount,
  linkClass,
  statusBadgeClass,
  statusLabel,
} from "@/components/admin/ui";
import type { SubmissionStatus } from "@/lib/submission-types";

export function PageHeader({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children?: React.ReactNode;
}) {
  return (
    <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          {title}
        </h1>
        {description ? (
          <p className="mt-2 max-w-prose text-base leading-relaxed text-ink-muted">
            {description}
          </p>
        ) : null}
      </div>
      {children}
    </header>
  );
}

export function StatusBadge({ status }: { status: SubmissionStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusBadgeClass[status]}`}
    >
      {statusLabel[status]}
    </span>
  );
}

export function ErrorNote({ children }: { children: React.ReactNode }) {
  return (
    <p
      role="alert"
      className="rounded-md border border-red-400/50 bg-red-500/10 px-4 py-3 text-sm text-red-200"
    >
      {children}
    </p>
  );
}

export function EmptyState({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-lg border border-dashed border-white/20 px-6 py-14 text-center">
      <p className="text-lg font-semibold">{title}</p>
      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-ink-muted">
        {children}
      </p>
    </div>
  );
}

export function Pagination({
  page,
  hasNext,
  hrefFor,
}: {
  page: number;
  hasNext: boolean;
  hrefFor: (page: number) => string;
}) {
  if (page <= 1 && !hasNext) return null;
  const btn =
    "inline-flex min-h-11 items-center rounded-md border border-white/25 px-4 text-sm font-medium transition hover:border-white/55 hover:bg-white/[0.06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";
  const off =
    "inline-flex min-h-11 items-center rounded-md border border-white/10 px-4 text-sm text-ink-muted";
  return (
    <nav
      aria-label="Pagination"
      className="mt-6 flex items-center justify-between gap-4"
    >
      {page > 1 ? (
        <Link href={hrefFor(page - 1)} rel="prev" className={btn}>
          Previous
        </Link>
      ) : (
        <span className={off} aria-disabled="true">
          Previous
        </span>
      )}
      <span className="text-sm text-ink-muted">Page {page}</span>
      {hasNext ? (
        <Link href={hrefFor(page + 1)} rel="next" className={btn}>
          Next
        </Link>
      ) : (
        <span className={off} aria-disabled="true">
          Next
        </span>
      )}
    </nav>
  );
}

const STATUS_TABS = [
  { value: "new", label: "New" },
  { value: "reviewed", label: "Reviewed" },
  { value: "archived", label: "Archived" },
  { value: "all", label: "All" },
] as const;

export function StatusTabs({
  current,
  hrefFor,
  counts,
  truncated,
}: {
  current: SubmissionStatus | "all";
  hrefFor: (status: SubmissionStatus | "all") => string;
  counts: Partial<Record<SubmissionStatus | "all", number>> | null;
  truncated: boolean;
}) {
  return (
    <nav aria-label="Filter by status" className="mb-6 overflow-x-auto">
      <ul className="flex min-w-max gap-1 border-b border-white/12">
        {STATUS_TABS.map((t) => {
          const on = t.value === current;
          const n = counts?.[t.value];
          return (
            <li key={t.value}>
              <Link
                href={hrefFor(t.value)}
                aria-current={on ? "page" : undefined}
                className={`-mb-px inline-flex min-h-11 items-center gap-2 border-b-2 px-4 text-sm transition focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white ${
                  on
                    ? "border-white font-semibold text-ink"
                    : "border-transparent text-ink-muted hover:text-ink"
                }`}
              >
                {t.label}
                {n !== undefined ? (
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs ${
                      on ? "bg-white text-black" : "bg-white/10 text-ink-muted"
                    }`}
                  >
                    {formatCount(n, truncated)}
                  </span>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

export function BackLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <Link href={href} className={`inline-block text-sm text-ink-muted ${linkClass}`}>
      {children}
    </Link>
  );
}

function Bar({ className }: { className: string }) {
  return (
    <div
      className={`animate-pulse rounded-md bg-white/[0.07] motion-reduce:animate-none ${className}`}
    />
  );
}

export function ListSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <div role="status" aria-live="polite" aria-label="Loading">
      <span className="sr-only">Loading</span>
      <Bar className="mb-6 h-11 w-full max-w-md" />
      <div className="space-y-2">
        {Array.from({ length: rows }, (_, i) => (
          <Bar key={i} className="h-[4.5rem] w-full" />
        ))}
      </div>
    </div>
  );
}

export function BlockSkeleton() {
  return (
    <div role="status" aria-label="Loading" className="space-y-4">
      <span className="sr-only">Loading</span>
      <Bar className="h-10 w-2/3" />
      <Bar className="h-5 w-1/3" />
      <Bar className="h-48 w-full" />
    </div>
  );
}

export function ShellSkeleton() {
  return (
    <div className="min-h-screen md:grid md:grid-cols-[17rem_minmax(0,1fr)]">
      <div className="hidden border-r border-white/12 p-5 md:block">
        <Bar className="mb-8 h-8 w-32" />
        <div className="space-y-2">
          {Array.from({ length: 5 }, (_, i) => (
            <Bar key={i} className="h-11 w-full" />
          ))}
        </div>
      </div>
      <div className="px-4 pt-8 sm:px-8 md:pt-12">
        <div className="mx-auto max-w-5xl">
          <BlockSkeleton />
        </div>
      </div>
    </div>
  );
}
