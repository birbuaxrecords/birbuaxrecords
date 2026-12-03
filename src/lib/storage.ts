import "server-only";

import { BlobNotFoundError, del, get, head, list, put, rename as blobRename, setTtl } from "@vercel/blob";
import { randomBytes } from "node:crypto";
import { createReadStream } from "node:fs";
import { mkdir, readFile, readdir, rename, stat, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { DEMO_AUDIO_EXTS, DEMO_AUDIO_FORMATS, type DemoAudioExt } from "@/lib/submission-types";

/**
 * Minimal JSON object store used by submissions and users.
 *
 * Backend: private Vercel Blob. Local mode (files under web/.data/) is possible
 * only when ADMIN_LOCAL_STORAGE=1 AND NODE_ENV is not "production" AND VERCEL is
 * not set. Anywhere else the Blob backend is used, whatever the flag says.
 */

export function isLocalStorage(): boolean {
  return (
    process.env.ADMIN_LOCAL_STORAGE === "1" &&
    process.env.NODE_ENV !== "production" &&
    !process.env.VERCEL
  );
}

const LOCAL_ROOT = path.resolve(process.cwd(), ".data");
const LIST_PAGE = 1000;

export type StoredObject = { pathname: string; uploadedAt: Date };

// Callers only pass pathnames built from validated ids; this is defence in depth
// so the local backend can never leave .data/.
const SAFE_PATH_RE = /^[A-Za-z0-9][A-Za-z0-9._/-]*$/;

function assertSafePathname(pathname: string): void {
  if (
    typeof pathname !== "string" ||
    pathname.length > 300 ||
    !SAFE_PATH_RE.test(pathname) ||
    pathname.includes("..") ||
    pathname.includes("//")
  ) {
    throw new Error("Invalid storage pathname");
  }
}

function localFile(pathname: string): string {
  assertSafePathname(pathname);
  const file = path.resolve(LOCAL_ROOT, pathname);
  if (!file.startsWith(LOCAL_ROOT + path.sep)) {
    throw new Error("Invalid storage pathname");
  }
  return file;
}

async function walk(dir: string, rel: string, out: string[]): Promise<void> {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return;
    throw err;
  }
  for (const e of entries) {
    const next = rel ? `${rel}/${e.name}` : e.name;
    if (e.isDirectory()) await walk(path.join(dir, e.name), next, out);
    else if (e.isFile() && !e.name.endsWith(".tmp")) out.push(next);
  }
}

/** Write JSON at a pathname. With overwrite=false an existing object is an error. */
export async function putJson(
  pathname: string,
  data: unknown,
  opts: { overwrite: boolean },
): Promise<void> {
  const body = JSON.stringify(data);
  if (isLocalStorage()) {
    const file = localFile(pathname);
    await mkdir(path.dirname(file), { recursive: true });
    if (!opts.overwrite) {
      await writeFile(file, body, { flag: "wx", mode: 0o600 });
      return;
    }
    const tmp = `${file}.${randomBytes(6).toString("hex")}.tmp`;
    await writeFile(tmp, body, { mode: 0o600 });
    await rename(tmp, file);
    return;
  }
  await put(pathname, body, {
    access: "private",
    addRandomSuffix: false,
    allowOverwrite: opts.overwrite,
    contentType: "application/json",
  });
}

/** Read and parse JSON, or null when the object does not exist. */
export async function getJson<T>(pathname: string): Promise<T | null> {
  if (isLocalStorage()) {
    try {
      return JSON.parse(await readFile(localFile(pathname), "utf8")) as T;
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw err;
    }
  }
  // useCache: false so writes are visible immediately.
  const result = await get(pathname, { access: "private", useCache: false });
  if (!result || result.statusCode !== 200) return null;
  return JSON.parse(await new Response(result.stream).text()) as T;
}

/**
 * List objects under a prefix, sorted by pathname. At most maxCalls pages of
 * LIST_PAGE entries are fetched; truncated is true when more remain.
 */
export async function listObjects(
  prefix: string,
  maxCalls = 5,
): Promise<{ objects: StoredObject[]; truncated: boolean }> {
  if (isLocalStorage()) {
    assertSafePathname(prefix);
    const names: string[] = [];
    await walk(LOCAL_ROOT, "", names);
    const matching = names.filter((n) => n.startsWith(prefix)).sort();
    const cap = LIST_PAGE * maxCalls;
    const objects = await Promise.all(
      matching.slice(0, cap).map(async (pathname) => ({
        pathname,
        uploadedAt: (await stat(localFile(pathname))).mtime,
      })),
    );
    return { objects, truncated: matching.length > cap };
  }
  const objects: StoredObject[] = [];
  let cursor: string | undefined;
  let calls = 0;
  let more = false;
  do {
    const page = await list({ prefix, cursor, limit: LIST_PAGE });
    calls += 1;
    for (const b of page.blobs) {
      objects.push({ pathname: b.pathname, uploadedAt: b.uploadedAt });
    }
    more = page.hasMore;
    cursor = page.hasMore ? page.cursor : undefined;
  } while (cursor && calls < maxCalls);
  objects.sort((a, b) => (a.pathname < b.pathname ? -1 : a.pathname > b.pathname ? 1 : 0));
  return { objects, truncated: more };
}

/** Delete one or more objects. Missing objects are not an error. */
export async function deleteObjects(pathnames: string | string[]): Promise<void> {
  const paths = Array.isArray(pathnames) ? pathnames : [pathnames];
  if (paths.length === 0) return;
  if (isLocalStorage()) {
    for (const p of paths) {
      try {
        await unlink(localFile(p));
      } catch (err) {
        if ((err as NodeJS.ErrnoException).code !== "ENOENT") throw err;
      }
    }
    return;
  }
  await del(paths);
}

// ---------------------------------------------------------------------------
// Binary objects (demo MP3s). Same two backends as the JSON helpers above.
// ---------------------------------------------------------------------------

export class ObjectNotFoundError extends Error {
  constructor() {
    super("Object not found");
  }
}

export class ObjectTooLargeError extends Error {
  constructor() {
    super("Object too large");
  }
}

function localContentType(pathname: string): string {
  const ext = pathname.slice(pathname.lastIndexOf(".") + 1);
  if ((DEMO_AUDIO_EXTS as string[]).includes(ext)) {
    return DEMO_AUDIO_FORMATS[ext as DemoAudioExt].serve;
  }
  if (pathname.endsWith(".json")) return "application/json";
  return "application/octet-stream";
}

/** Size and content type of an object, or null when it does not exist. */
export async function headObject(
  pathname: string,
): Promise<{ size: number; contentType: string } | null> {
  assertSafePathname(pathname);
  if (isLocalStorage()) {
    try {
      const st = await stat(localFile(pathname));
      if (!st.isFile()) return null;
      return { size: st.size, contentType: localContentType(pathname) };
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw err;
    }
  }
  try {
    const h = await head(pathname);
    return { size: h.size, contentType: h.contentType };
  } catch (err) {
    if (err instanceof BlobNotFoundError) return null;
    throw err;
  }
}

/**
 * Move an object to a new pathname (never overwrites). On Blob, rename() copies
 * and deletes the source. The TTL of a pending upload may survive the move, so
 * the caller clears it with clearTtl() only after the submission is stored.
 */
export async function moveObject(
  from: string,
  to: string,
  opts: { contentType: string },
): Promise<void> {
  assertSafePathname(from);
  assertSafePathname(to);
  if (isLocalStorage()) {
    const src = localFile(from);
    const dst = localFile(to);
    await mkdir(path.dirname(dst), { recursive: true });
    try {
      await stat(dst);
      throw new Error("Destination exists");
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== "ENOENT") throw err;
    }
    try {
      await rename(src, dst);
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === "ENOENT") throw new ObjectNotFoundError();
      throw err;
    }
    return;
  }
  try {
    await blobRename(from, to, {
      access: "private",
      addRandomSuffix: false,
      allowOverwrite: false,
      contentType: opts.contentType,
    });
  } catch (err) {
    if (err instanceof BlobNotFoundError) throw new ObjectNotFoundError();
    throw err;
  }
}

/**
 * Remove an object's TTL (Blob only; local files never expire). Retried, and
 * throws if it still fails so the caller can decide what to do.
 */
export async function clearTtl(pathname: string): Promise<void> {
  assertSafePathname(pathname);
  if (isLocalStorage()) return;
  let lastError: unknown;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      await setTtl(pathname, { ttlDays: null });
      return;
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError;
}

/**
 * Local mode only: stream a body to a new object, stopping with
 * ObjectTooLargeError as soon as maxBytes is exceeded. Never overwrites.
 */
export async function putBinary(
  pathname: string,
  body: ReadableStream<Uint8Array>,
  opts: { maxBytes: number },
): Promise<void> {
  if (!isLocalStorage()) throw new Error("putBinary is local mode only");
  const file = localFile(pathname);
  await mkdir(path.dirname(file), { recursive: true });
  const tmp = `${file}.${randomBytes(6).toString("hex")}.tmp`;
  const chunks: Uint8Array[] = [];
  let total = 0;
  const reader = body.getReader();
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > opts.maxBytes) {
        await reader.cancel().catch(() => undefined);
        throw new ObjectTooLargeError();
      }
      chunks.push(value);
    }
    await writeFile(tmp, Buffer.concat(chunks), { mode: 0o600, flag: "wx" });
    await rename(tmp, file);
  } catch (err) {
    await unlink(tmp).catch(() => undefined);
    throw err;
  }
}

export type StreamResult = {
  status: 200 | 206;
  contentLength: number | null;
  contentRange: string | null;
  stream: ReadableStream<Uint8Array>;
};

/**
 * Stream an object, optionally a byte range (inclusive start and end, already
 * validated against the object size by the caller). Null when missing.
 */
export async function getStream(
  pathname: string,
  opts: { range?: { start: number; end: number } } = {},
): Promise<StreamResult | null> {
  assertSafePathname(pathname);
  const range = opts.range;
  if (isLocalStorage()) {
    const file = localFile(pathname);
    let size: number;
    try {
      const st = await stat(file);
      if (!st.isFile()) return null;
      size = st.size;
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw err;
    }
    const start = range ? range.start : 0;
    const end = range ? Math.min(range.end, size - 1) : size - 1;
    const stream = Readable.toWeb(
      createReadStream(file, { start, end }),
    ) as unknown as ReadableStream<Uint8Array>;
    return {
      status: range ? 206 : 200,
      contentLength: Math.max(0, end - start + 1),
      contentRange: range ? `bytes ${start}-${end}/${size}` : null,
      stream,
    };
  }
  const result = await get(pathname, {
    access: "private",
    useCache: false,
    headers: range ? { Range: `bytes=${range.start}-${range.end}` } : undefined,
  });
  if (!result || result.statusCode !== 200) return null;
  // The SDK reports 200 for any ok response, so a partial reply is told apart
  // by its Content-Range header.
  const contentRange = result.headers.get("content-range");
  const lengthHeader = result.headers.get("content-length");
  const length = lengthHeader === null ? NaN : Number(lengthHeader);
  return {
    status: contentRange ? 206 : 200,
    contentLength: Number.isFinite(length) ? length : null,
    contentRange,
    stream: result.stream,
  };
}
