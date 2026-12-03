import type { SubmissionResponse } from "@/lib/submission-types";
import {
  createSubmission,
  DemoAudioError,
  validateSubmission,
} from "@/lib/submissions";

const MAX_BODY_BYTES = 20 * 1024;
const RATE_LIMIT = 5;
const RATE_WINDOW_MS = 10 * 60 * 1000;

// Best-effort per-IP limiter. State lives in this server instance's memory, so
// on serverless (Vercel) each warm instance keeps its own counters and they
// reset on cold start. It slows casual abuse only; use a shared store (for
// example Vercel KV or the Firewall rate limiting rules) for a hard limit.
const hits = new Map<string, number[]>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
  if (recent.length >= RATE_LIMIT) {
    hits.set(ip, recent);
    return true;
  }
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) {
    for (const [key, times] of hits) {
      if (times.every((t) => now - t >= RATE_WINDOW_MS)) hits.delete(key);
    }
  }
  return false;
}

function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  return (
    forwarded?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown"
  );
}

function json(body: SubmissionResponse, status: number): Response {
  return Response.json(body, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

/** Reads the body as a stream and stops as soon as the limit is exceeded. */
async function readLimited(request: Request): Promise<string | null> {
  if (!request.body) return "";
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > MAX_BODY_BYTES) {
      await reader.cancel().catch(() => undefined);
      return null;
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) {
    bytes.set(c, offset);
    offset += c.byteLength;
  }
  return new TextDecoder().decode(bytes);
}

/** Same-origin check: reject a mismatching Origin or a cross-site fetch. */
function crossOrigin(request: Request): boolean {
  if (request.headers.get("sec-fetch-site") === "cross-site") return true;
  const origin = request.headers.get("origin");
  if (origin === null) return false;
  try {
    return new URL(origin).origin !== new URL(request.url).origin;
  } catch {
    return true;
  }
}

export async function POST(request: Request): Promise<Response> {
  if (crossOrigin(request)) {
    return json({ ok: false, error: "Request not allowed." }, 403);
  }

  const contentType = request.headers.get("content-type") ?? "";
  if (contentType.split(";")[0].trim().toLowerCase() !== "application/json") {
    return json({ ok: false, error: "Unsupported content type." }, 415);
  }

  const declared = Number(request.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) {
    return json({ ok: false, error: "Submission is too large." }, 413);
  }

  let text: string | null;
  try {
    text = await readLimited(request);
  } catch {
    return json({ ok: false, error: "Invalid request." }, 400);
  }
  if (text === null) {
    return json({ ok: false, error: "Submission is too large." }, 413);
  }

  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return json({ ok: false, error: "Invalid request." }, 400);
  }

  // Honeypot: pretend success so bots do not learn they were filtered.
  const honeypot = (body as { website?: unknown } | null)?.website;
  if (typeof honeypot === "string" && honeypot.trim() !== "") {
    return json({ ok: true, id: crypto.randomUUID() }, 201);
  }

  if (rateLimited(clientIp(request))) {
    return json(
      { ok: false, error: "Too many submissions. Please try again later." },
      429,
    );
  }

  const result = validateSubmission(body);
  if (!result.ok) return json({ ok: false, error: result.error }, 400);

  try {
    const submission =
      result.kind === "demo"
        ? await createSubmission("demo", result.fields, result.audioUpload)
        : await createSubmission("contact", result.fields);
    return json({ ok: true, id: submission.id }, 201);
  } catch (err) {
    if (err instanceof DemoAudioError) {
      return json({ ok: false, error: err.message }, 400);
    }
    return json(
      { ok: false, error: "Something went wrong. Please try again." },
      500,
    );
  }
}
