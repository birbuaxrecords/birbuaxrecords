import "server-only";

import { del, get, list, put } from "@vercel/blob";
import type {
  ContactFields,
  DemoFields,
  Submission,
  SubmissionKind,
  SubmissionStatus,
} from "@/lib/submission-types";
import { SUBMISSION_STATUSES } from "@/lib/submission-types";

const ROOT = "submissions/";
const ID_RE =
  /^\d{13}-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const EMAIL_RE = /^[A-Za-z0-9._+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/;
const EMAIL_MAX = 254;
// Inverted timestamp: lexicographic pathname order is newest first.
const TS_CEILING = 9_999_999_999_999;

const SHORT_MAX = 200;
const LONG_MAX = 5000;

/** Ids look like "<13-digit inverted timestamp>-<uuid>"; no other shape reaches a path. */
export function isValidSubmissionId(id: unknown): id is string {
  return typeof id === "string" && ID_RE.test(id);
}

/** Strict address check, used on input and again before rendering a mailto link. */
export function isValidEmail(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.length <= EMAIL_MAX &&
    EMAIL_RE.test(value)
  );
}

export function isValidStatus(status: unknown): status is SubmissionStatus {
  return (
    typeof status === "string" &&
    (SUBMISSION_STATUSES as readonly string[]).includes(status)
  );
}

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

type FieldSpec = { required: boolean; max: number };

const DEMO_SPEC: Record<keyof DemoFields, FieldSpec> = {
  name: { required: true, max: SHORT_MAX },
  email: { required: true, max: EMAIL_MAX },
  phone: { required: false, max: SHORT_MAX },
  artist: { required: true, max: SHORT_MAX },
  genre: { required: false, max: SHORT_MAX },
  link: { required: true, max: SHORT_MAX },
  socials: { required: false, max: SHORT_MAX },
  story: { required: false, max: LONG_MAX },
};

const CONTACT_SPEC: Record<keyof ContactFields, FieldSpec> = {
  name: { required: true, max: SHORT_MAX },
  email: { required: true, max: EMAIL_MAX },
  phone: { required: false, max: SHORT_MAX },
  topic: { required: true, max: SHORT_MAX },
  message: { required: true, max: LONG_MAX },
};

const LABELS: Record<string, string> = {
  name: "Name",
  email: "Email",
  phone: "Phone",
  artist: "Artist name",
  genre: "Genre",
  link: "Demo link",
  socials: "Socials",
  story: "Story",
  topic: "Topic",
  message: "Message",
};

export type ValidationResult =
  | { ok: true; kind: "demo"; fields: DemoFields }
  | { ok: true; kind: "contact"; fields: ContactFields }
  | { ok: false; error: string };

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function pick(
  raw: Record<string, unknown>,
  spec: Record<string, FieldSpec>,
): { ok: true; values: Record<string, string> } | { ok: false; error: string } {
  const values: Record<string, string> = {};
  for (const [key, rule] of Object.entries(spec)) {
    const label = LABELS[key] ?? key;
    const v = raw[key];
    if (v !== undefined && typeof v !== "string") {
      return { ok: false, error: `${label} is not valid.` };
    }
    const value = (v ?? "").trim();
    if (!value) {
      if (rule.required) {
        return { ok: false, error: `${label} is required.` };
      }
      continue;
    }
    if (value.length > rule.max) {
      return { ok: false, error: `${label} is too long.` };
    }
    values[key] = value;
  }
  return { ok: true, values };
}

export function validateSubmission(req: unknown): ValidationResult {
  if (!req || typeof req !== "object" || Array.isArray(req)) {
    return { ok: false, error: "Invalid request." };
  }
  const { kind, fields } = req as { kind?: unknown; fields?: unknown };
  if (kind !== "demo" && kind !== "contact") {
    return { ok: false, error: "Invalid submission type." };
  }
  if (!fields || typeof fields !== "object" || Array.isArray(fields)) {
    return { ok: false, error: "Invalid request." };
  }
  const raw = fields as Record<string, unknown>;

  const picked = pick(raw, kind === "demo" ? DEMO_SPEC : CONTACT_SPEC);
  if (!picked.ok) return picked;
  const v = picked.values;

  if (!isValidEmail(v.email)) {
    return { ok: false, error: "Enter a valid email address." };
  }
  if (kind === "demo") {
    if (!isHttpUrl(v.link)) {
      return { ok: false, error: "Demo link must start with http:// or https://." };
    }
    return { ok: true, kind, fields: v as unknown as DemoFields };
  }
  return { ok: true, kind, fields: v as unknown as ContactFields };
}

// ---------------------------------------------------------------------------
// Storage (private Vercel Blob; one JSON blob per submission)
//
// Pathname: submissions/<invertedTs>-<uuid>.<kind>.<status>.json
// The id is "<invertedTs>-<uuid>" and never changes. Kind and status live in the
// pathname, so ordering (newest first), kind/status filtering and the "new"
// counts need only list() calls, never reads. Blob content is read only for the
// rows actually shown (at most PAGE_SIZE per request) and for the detail page.
// A status change writes the new pathname first and then deletes the old one;
// if the delete fails, two entries share an id and the most recently uploaded
// one wins, so nothing is lost and the state self-heals on the next change.
// ---------------------------------------------------------------------------

export const PAGE_SIZE = 25;
const LIST_LIMIT = 1000;
// Upper bound on list() calls per request, so one request never scans an
// unbounded store. Beyond LIST_LIMIT * MAX_LIST_CALLS entries, the oldest are
// not shown and counts are reported as truncated.
const MAX_LIST_CALLS = 5;

const PATH_RE =
  /^submissions\/(\d{13}-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.(demo|contact)\.(new|reviewed|archived)\.json$/;

type Entry = {
  id: string;
  kind: SubmissionKind;
  status: SubmissionStatus;
  pathname: string;
  uploadedAt: number;
};

function pathFor(id: string, kind: SubmissionKind, status: SubmissionStatus): string {
  return `${ROOT}${id}.${kind}.${status}.json`;
}

function parseEntry(pathname: string, uploadedAt: Date): Entry | null {
  const m = PATH_RE.exec(pathname);
  if (!m) return null;
  return {
    id: m[1],
    kind: m[2] as SubmissionKind,
    status: m[3] as SubmissionStatus,
    pathname,
    uploadedAt: uploadedAt.getTime(),
  };
}

/** Collapse entries sharing an id (interrupted status change): latest upload wins. */
function dedupe(entries: Entry[]): Entry[] {
  const byId = new Map<string, Entry>();
  for (const e of entries) {
    const cur = byId.get(e.id);
    if (!cur || e.uploadedAt > cur.uploadedAt) byId.set(e.id, e);
  }
  return [...byId.values()];
}

async function listEntries(
  prefix: string,
  maxCalls: number,
): Promise<{ entries: Entry[]; truncated: boolean }> {
  const entries: Entry[] = [];
  let cursor: string | undefined;
  let calls = 0;
  let more = false;
  do {
    const page = await list({ prefix, cursor, limit: LIST_LIMIT });
    calls += 1;
    for (const blob of page.blobs) {
      const e = parseEntry(blob.pathname, blob.uploadedAt);
      if (e) entries.push(e);
    }
    more = page.hasMore;
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor && calls < maxCalls);
  return { entries: dedupe(entries), truncated: more };
}

async function readBlob(entry: Entry): Promise<Submission | null> {
  // useCache: false so status changes are visible immediately.
  const result = await get(entry.pathname, {
    access: "private",
    useCache: false,
  });
  if (!result || result.statusCode !== 200) return null;
  const text = await new Response(result.stream).text();
  const parsed = JSON.parse(text) as Submission;
  // Identity, kind and status come from the pathname, not the content.
  return {
    ...parsed,
    id: entry.id,
    kind: entry.kind,
    status: entry.status,
  } as Submission;
}

export async function createSubmission(
  kind: "demo",
  fields: DemoFields,
): Promise<Submission>;
export async function createSubmission(
  kind: "contact",
  fields: ContactFields,
): Promise<Submission>;
export async function createSubmission(
  kind: SubmissionKind,
  fields: DemoFields | ContactFields,
): Promise<Submission> {
  const now = Date.now();
  const id = `${String(TS_CEILING - now).padStart(13, "0")}-${crypto.randomUUID()}`;
  const submission = {
    id,
    kind,
    status: "new",
    createdAt: new Date(now).toISOString(),
    fields,
  } as Submission;
  await put(pathFor(id, kind, "new"), JSON.stringify(submission), {
    access: "private",
    addRandomSuffix: false,
    allowOverwrite: false,
    contentType: "application/json",
  });
  return submission;
}

export type SubmissionCounts = { all: number; demo: number; contact: number };

export type SubmissionPage = {
  items: Submission[];
  page: number;
  hasNext: boolean;
  /** Count of "new" submissions per kind, from pathnames only. */
  newCounts: SubmissionCounts;
  /** True when the store is larger than the scan cap (counts and paging are partial). */
  truncated: boolean;
  /** True when the store holds no submissions at all (within the scan cap). */
  empty: boolean;
};

export async function listSubmissionPage(opts: {
  kind?: SubmissionKind;
  status?: SubmissionStatus;
  page?: number;
}): Promise<SubmissionPage> {
  const page =
    Number.isInteger(opts.page) && (opts.page as number) >= 1
      ? Math.min(opts.page as number, 1000)
      : 1;
  const { entries, truncated } = await listEntries(ROOT, MAX_LIST_CALLS);
  // Ids start with the inverted timestamp, so ascending id order is newest first.
  entries.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));

  const newCounts: SubmissionCounts = { all: 0, demo: 0, contact: 0 };
  for (const e of entries) {
    if (e.status === "new") {
      newCounts.all += 1;
      if (e.kind === "demo") newCounts.demo += 1;
      else newCounts.contact += 1;
    }
  }

  const matching = entries.filter(
    (e) =>
      (!opts.kind || e.kind === opts.kind) &&
      (!opts.status || e.status === opts.status),
  );
  const start = (page - 1) * PAGE_SIZE;
  const slice = matching.slice(start, start + PAGE_SIZE);
  const loaded = await Promise.all(slice.map((e) => readBlob(e).catch(() => null)));
  return {
    items: loaded.filter((s): s is Submission => s !== null),
    page,
    hasNext: start + PAGE_SIZE < matching.length,
    newCounts,
    truncated,
    empty: entries.length === 0,
  };
}

async function findEntry(id: string): Promise<Entry | null> {
  if (!isValidSubmissionId(id)) return null;
  // The id is validated above, so the prefix cannot escape the submission namespace.
  const { entries } = await listEntries(`${ROOT}${id}.`, 1);
  return entries.find((e) => e.id === id) ?? null;
}

export async function getSubmission(id: string): Promise<Submission | null> {
  const entry = await findEntry(id);
  return entry ? readBlob(entry) : null;
}

export async function setSubmissionStatus(
  id: string,
  status: SubmissionStatus,
): Promise<void> {
  if (!isValidSubmissionId(id) || !isValidStatus(status)) {
    throw new Error("Invalid id or status");
  }
  const entry = await findEntry(id);
  if (!entry) throw new Error("Submission not found");
  if (entry.status === status) return;
  const existing = await readBlob(entry);
  if (!existing) throw new Error("Submission not found");
  await put(
    pathFor(id, entry.kind, status),
    JSON.stringify({ ...existing, status }),
    {
      access: "private",
      addRandomSuffix: false,
      allowOverwrite: true,
      contentType: "application/json",
    },
  );
  try {
    await del(entry.pathname);
  } catch {
    // The new pathname is already written and is the newest upload, so it wins
    // over the stale one. Do not fail the action for a leftover duplicate.
  }
}

export async function deleteSubmission(id: string): Promise<void> {
  if (!isValidSubmissionId(id)) throw new Error("Invalid id");
  // Raw list (no dedupe) so every leftover duplicate is removed too.
  const page = await list({ prefix: `${ROOT}${id}.`, limit: 20 });
  const paths = page.blobs
    .map((b) => b.pathname)
    .filter((p) => PATH_RE.exec(p)?.[1] === id);
  if (paths.length > 0) await del(paths);
}
