import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DemoAudioPlayer } from "@/components/admin/DemoAudioPlayer";
import { DeleteButton } from "@/components/admin/DeleteButton";
import { ExternalIcon } from "@/components/admin/icons";
import { BackLink, BlockSkeleton, StatusBadge } from "@/components/admin/parts";
import { StatusButtons } from "@/components/admin/StatusButtons";
import {
  buttonClass,
  formatDate,
  linkClass,
  panelClass,
  primaryButtonClass,
  safeTel,
  safeUrl,
} from "@/components/admin/ui";
import { audioLabel } from "@/lib/demo-upload-client";
import { requireAdmin } from "@/lib/auth";
import { getSubmission, isValidEmail } from "@/lib/submissions";
import { adminAudioUrl, type Submission } from "@/lib/submission-types";

export const metadata = { title: "Submission" };

export default function SubmissionPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense fallback={<BlockSkeleton />}>
      <Detail params={params} />
    </Suspense>
  );
}

function Row({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-1 px-5 py-4 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-4">
      <dt className="text-sm text-ink-muted">{label}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </div>
  );
}

const none = <span className="text-ink-muted">Not provided</span>;

/** Re-check the stored value: only a strictly valid address becomes a link. */
function EmailValue({ value }: { value: string }) {
  return isValidEmail(value) ? (
    <a href={`mailto:${encodeURIComponent(value)}`} className={linkClass}>
      {value}
    </a>
  ) : (
    <span className="break-all">{value}</span>
  );
}

function PhoneValue({ value }: { value?: string }) {
  const v = value?.trim();
  if (!v) return none;
  const tel = safeTel(v);
  return tel ? (
    <a href={`tel:${tel}`} className={linkClass}>
      {v}
    </a>
  ) : (
    <span>{v}</span>
  );
}

function Prose({ text, label }: { text?: string; label: string }) {
  const v = text?.trim();
  return (
    <section aria-label={label} className={`${panelClass} p-5 sm:p-6`}>
      <h2 className="mb-3 text-sm font-semibold text-ink-muted">{label}</h2>
      {v ? (
        <p className="max-w-[68ch] whitespace-pre-wrap break-words text-base leading-relaxed sm:text-lg sm:leading-8">
          {v}
        </p>
      ) : (
        <p className="text-ink-muted">Nothing was written.</p>
      )}
    </section>
  );
}

function Socials({ value }: { value?: string }) {
  const v = value?.trim();
  if (!v) return none;
  // One entry per line or comma; each http(s) entry becomes a link.
  const parts = v
    .split(/[\n,]+/)
    .map((p) => p.trim())
    .filter(Boolean);
  return (
    <ul className="space-y-1">
      {parts.map((p, i) => {
        const url = safeUrl(p);
        return (
          <li key={i} className="break-all">
            {url ? (
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className={linkClass}
              >
                {p}
                <span className="sr-only"> (opens in a new tab)</span>
              </a>
            ) : (
              p
            )}
          </li>
        );
      })}
    </ul>
  );
}

function formatSize(bytes: number) {
  return bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function DemoAudioCard({ s }: { s: Extract<Submission, { kind: "demo" }> }) {
  const audio = s.fields.audio;
  if (!audio) return null;
  const src = adminAudioUrl(s.id);
  return (
    <section
      aria-labelledby="demo-audio"
      className={`${panelClass} mb-8 p-5 sm:p-6`}
    >
      <h2 id="demo-audio" className="mb-4 text-sm font-semibold text-ink-muted">
        Demo audio
      </h2>
      <DemoAudioPlayer src={src} label={`Demo audio by ${s.fields.artist}`} />
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <p className="min-w-0 flex-1 text-sm">
          <span className="break-all">{audio.name}</span>
          <span className="text-ink-muted"> · {formatSize(audio.size)}</span>
        </p>
        <a href={`${src}?download=1`} className={buttonClass}>
          Download {audioLabel(audio.pathname)}
        </a>
      </div>
    </section>
  );
}

function DemoDetail({ s }: { s: Extract<Submission, { kind: "demo" }> }) {
  const f = s.fields;
  const url = safeUrl(f.link);
  return (
    <>
      <DemoAudioCard s={s} />
      {url || f.link ? (
        <div className="mb-8 flex flex-wrap items-center gap-4">
          {url ? (
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className={`${primaryButtonClass} min-h-12 px-6 text-base`}
            >
              Open demo
              <ExternalIcon />
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          ) : f.link ? (
            <p className="text-sm text-ink-muted">
              The demo link is not a web address, so it is not shown as a link:{" "}
              <span className="break-all text-ink">{f.link}</span>
            </p>
          ) : null}
        </div>
      ) : null}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
        <Prose label="About the track" text={f.story} />
        <div className="space-y-6">
          <dl className={`${panelClass} divide-y divide-white/10`}>
            <Row label="Genre">{f.genre?.trim() || none}</Row>
            <Row label="Socials">
              <Socials value={f.socials} />
            </Row>
          </dl>
          <dl className={`${panelClass} divide-y divide-white/10`}>
            <Row label="Sent by">{f.name}</Row>
            <Row label="Email">
              <EmailValue value={f.email} />
            </Row>
            <Row label="Phone">
              <PhoneValue value={f.phone} />
            </Row>
          </dl>
        </div>
      </div>
    </>
  );
}

function MessageDetail({ s }: { s: Extract<Submission, { kind: "contact" }> }) {
  const f = s.fields;
  const canReply = isValidEmail(f.email);
  const subject = encodeURIComponent(`Re: ${f.topic}`);
  return (
    <>
      {canReply ? (
        <div className="mb-8">
          <a
            href={`mailto:${encodeURIComponent(f.email)}?subject=${subject}`}
            className={`${primaryButtonClass} min-h-12 px-6 text-base`}
          >
            Reply by email
          </a>
        </div>
      ) : null}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
        <Prose label="Message" text={f.message} />
        <dl className={`${panelClass} h-fit divide-y divide-white/10`}>
          <Row label="Topic">{f.topic}</Row>
          <Row label="From">{f.name}</Row>
          <Row label="Email">
            <EmailValue value={f.email} />
          </Row>
          <Row label="Phone">
            <PhoneValue value={f.phone} />
          </Row>
        </dl>
      </div>
    </>
  );
}

async function Detail({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const s = await getSubmission(id);
  if (!s) notFound();

  const isDemo = s.kind === "demo";
  const listHref = isDemo ? "/admin/demos" : "/admin/messages";

  return (
    <>
      <BackLink href={listHref}>
        Back to {isDemo ? "demos" : "messages"}
      </BackLink>

      <header className="mb-8 mt-5">
        <p className="mb-2 text-sm text-ink-muted">
          {isDemo ? "Demo" : "Message"}
        </p>
        <h1 className="break-words text-3xl font-bold tracking-tight sm:text-5xl">
          {s.kind === "demo" ? s.fields.artist : s.fields.topic}
        </h1>
        <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-ink-muted">
          <StatusBadge status={s.status} />
          <span>
            {s.kind === "demo"
              ? `Sent by ${s.fields.name}`
              : `From ${s.fields.name}`}
          </span>
          <time dateTime={s.createdAt}>{formatDate(s.createdAt)}</time>
        </p>
      </header>

      {s.kind === "demo" ? <DemoDetail s={s} /> : <MessageDetail s={s} />}

      <section
        aria-labelledby="actions"
        className="mt-12 space-y-5 border-t border-white/12 pt-8"
      >
        <h2 id="actions" className="text-lg font-semibold">
          Manage
        </h2>
        <StatusButtons id={s.id} status={s.status} />
        <DeleteButton id={s.id} redirectTo={listHref} />
      </section>
    </>
  );
}
