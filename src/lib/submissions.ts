import "server-only";

import type {
  ContactFields,
  DemoFields,
  Submission,
  SubmissionKind,
  SubmissionStatus,
} from "@/lib/submission-types";
import { SUBMISSION_STATUSES } from "@/lib/submission-types";
import type { SubmissionCounts } from "@/lib/admin-types";
import {
  clearTtl,
  deleteObjects,
  getJson,
  getStream,
  headObject,
  listObjects,
  moveObject,
  ObjectNotFoundError,
  putJson,
} from "@/lib/storage";
import {
  allFinalAudioPaths,
  finalAudioPath,
  hasLoneSurrogate,
  isAllowedStoredType,
  pendingAudioExt,
  readFirstBytes,
  sanitizeAudioName,
  verifyAudio,
} from "@/lib/demo-audio";
import { DEMO_AUDIO_FORMATS, DEMO_AUDIO_MAX_BYTES } from "@/lib/submission-types";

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

const DEMO_SPEC: Record<Exclude<keyof DemoFields, "audio">, FieldSpec> = {
  name: { required: true, max: SHORT_MAX },
  email: { required: true, max: EMAIL_MAX },
  phone: { required: false, max: SHORT_MAX },
  artist: { required: true, max: SHORT_MAX },
  genre: { required: false, max: SHORT_MAX },
  link: { required: false, max: SHORT_MAX },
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

/** A pending audio file the demo form uploaded and now asks the server to claim. */
export type DemoAudioUpload = { path: string; name: string };

export type ValidationResult =
  | { ok: true; kind: "demo"; fields: DemoFields; audioUpload?: DemoAudioUpload }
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
    if (hasLoneSurrogate(value)) {
      return { ok: false, error: `${label} is not valid.` };
    }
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
    if (v.link !== undefined && !isHttpUrl(v.link)) {
      return { ok: false, error: "Demo link must start with http:// or https://." };
    }
    const rawPath = raw.audioPath;
    const rawName = raw.audioName;
    let audioUpload: DemoAudioUpload | undefined;
    if (rawPath !== undefined && rawPath !== "") {
      const ext = pendingAudioExt(rawPath);
      if (!ext || typeof rawPath !== "string") {
        return { ok: false, error: "The uploaded file is not valid. Please upload it again." };
      }
      if (rawName !== undefined && typeof rawName !== "string") {
        return { ok: false, error: "The file name is not valid." };
      }
      audioUpload = {
        path: rawPath,
        name: sanitizeAudioName(typeof rawName === "string" ? rawName : "", ext),
      };
    }
    if (v.link === undefined && !audioUpload) {
      return { ok: false, error: "Add a demo link or upload an audio file." };
    }
    return { ok: true, kind, fields: v as unknown as DemoFields, audioUpload };
  }
  return { ok: true, kind, fields: v as unknown as ContactFields };
}

// ---------------------------------------------------------------------------
// Storage (private Vercel Blob or local files via lib/storage; one JSON object per submission)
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
  const { objects, truncated } = await listObjects(prefix, maxCalls);
  const entries: Entry[] = [];
  for (const o of objects) {
    const e = parseEntry(o.pathname, o.uploadedAt);
    if (e) entries.push(e);
  }
  return { entries: dedupe(entries), truncated };
}

async function readBlob(entry: Entry): Promise<Submission | null> {
  const parsed = await getJson<Submission>(entry.pathname);
  if (!parsed) return null;
  // Identity, kind and status come from the pathname, not the content.
  return {
    ...parsed,
    id: entry.id,
    kind: entry.kind,
    status: entry.status,
  } as Submission;
}

/** A claim failure the public can act on (maps to HTTP 400). */
export class DemoAudioError extends Error {
  constructor(message = "The uploaded file could not be found. Please upload it again.") {
    super(message);
  }
}

/** Check the pending object, then move it to its permanent private pathname. */
async function claimAudio(
  upload: DemoAudioUpload,
  submissionId: string,
): Promise<NonNullable<DemoFields["audio"]>> {
  const ext = pendingAudioExt(upload.path);
  if (!ext) throw new DemoAudioError();
  const head = await headObject(upload.path);
  if (!head || head.size <= 0 || head.size > DEMO_AUDIO_MAX_BYTES) {
    throw new DemoAudioError();
  }
  if (!isAllowedStoredType(ext, head.contentType)) throw new DemoAudioError();
  const ok = await verifyAudio(ext, head.size, async (start, length) => {
    if (start >= head.size) return new Uint8Array(0);
    const part = await getStream(upload.path, {
      range: { start, end: Math.min(start + length, head.size) - 1 },
    });
    if (!part) throw new DemoAudioError();
    // A store that ignores Range would hand back offset 0; never check the wrong bytes.
    if (
      start > 0 &&
      (part.status !== 206 || !part.contentRange?.startsWith(`bytes ${start}-`))
    ) {
      throw new DemoAudioError();
    }
    return readFirstBytes(part.stream, length);
  });
  if (!ok) throw new DemoAudioError();
  const pathname = finalAudioPath(submissionId, ext);
  try {
    await moveObject(upload.path, pathname, { contentType: DEMO_AUDIO_FORMATS[ext].serve });
  } catch (err) {
    if (err instanceof ObjectNotFoundError) throw new DemoAudioError();
    // Rename copies then deletes: a copy may exist at the fresh, unique final path.
    await deleteObjects(pathname).catch(() => undefined);
    throw err;
  }
  return { pathname, size: head.size, name: upload.name };
}

export async function createSubmission(
  kind: "demo",
  fields: DemoFields,
  audioUpload?: DemoAudioUpload,
): Promise<Submission>;
export async function createSubmission(
  kind: "contact",
  fields: ContactFields,
): Promise<Submission>;
export async function createSubmission(
  kind: SubmissionKind,
  fields: DemoFields | ContactFields,
  audioUpload?: DemoAudioUpload,
): Promise<Submission> {
  const now = Date.now();
  const id = `${String(TS_CEILING - now).padStart(13, "0")}-${crypto.randomUUID()}`;
  let stored = fields;
  let claimed: string | null = null;
  if (kind === "demo" && audioUpload) {
    const audio = await claimAudio(audioUpload, id);
    claimed = audio.pathname;
    stored = { ...(fields as DemoFields), audio };
  }
  const submission = {
    id,
    kind,
    status: "new",
    createdAt: new Date(now).toISOString(),
    fields: stored,
  } as Submission;
  try {
    await putJson(pathFor(id, kind, "new"), submission, { overwrite: false });
  } catch (err) {
    if (claimed) await deleteObjects(claimed).catch(() => undefined);
    throw err;
  }
  if (claimed) {
    // Only now that the submission exists is the pending TTL removed, so a
    // failed submission can never leave a permanent orphan. If clearing fails
    // the submission still succeeds (failing would make the visitor resubmit
    // a file that is already moved); the file would then expire, which is
    // logged so it can be fixed by hand.
    try {
      await clearTtl(claimed);
    } catch {
      console.error(`Could not clear the TTL on ${claimed}; it may expire.`);
    }
  }
  return submission;
}

type NewCounts = { all: number; demo: number; contact: number };

export type SubmissionPage = {
  items: Submission[];
  page: number;
  hasNext: boolean;
  /** Count of "new" submissions per kind, from pathnames only. */
  newCounts: NewCounts;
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

  const newCounts: NewCounts = { all: 0, demo: 0, contact: 0 };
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
  await putJson(
    pathFor(id, entry.kind, status),
    { ...existing, status },
    { overwrite: true },
  );
  try {
    await deleteObjects(entry.pathname);
  } catch {
    // The new pathname is already written and is the newest upload, so it wins
    // over the stale one. Do not fail the action for a leftover duplicate.
  }
}

export async function deleteSubmission(id: string): Promise<void> {
  if (!isValidSubmissionId(id)) throw new Error("Invalid id");
  // Raw list (no dedupe) so every leftover duplicate is removed too.
  const { objects } = await listObjects(`${ROOT}${id}.`, 1);
  const paths = objects
    .map((o) => o.pathname)
    .filter((p) => PATH_RE.exec(p)?.[1] === id);
  // Remove the attached audio too. Every candidate pathname is derived from the
  // id (one per allowed extension), never taken from stored content, so this is
  // safe and also covers a half-deleted state. Missing objects are not an error.
  await deleteObjects([...paths, ...allFinalAudioPaths(id)]);
}

/** Totals and "new" counts per kind, from pathnames only (no object reads). */
export async function getSubmissionCounts(): Promise<SubmissionCounts> {
  const { entries, truncated } = await listEntries(ROOT, MAX_LIST_CALLS);
  const counts: SubmissionCounts = {
    demo: { total: 0, new: 0 },
    contact: { total: 0, new: 0 },
    truncated,
  };
  for (const e of entries) {
    const bucket = counts[e.kind];
    bucket.total += 1;
    if (e.status === "new") bucket.new += 1;
  }
  return counts;
}
