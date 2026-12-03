import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import {
  clientIp,
  createRateLimiter,
  crossOrigin,
  UPLOAD_PATHNAME_RE,
} from "@/lib/demo-audio";
import { isLocalStorage } from "@/lib/storage";
import {
  DEMO_AUDIO_CONTENT_TYPES,
  DEMO_AUDIO_MAX_BYTES,
} from "@/lib/submission-types";

const MAX_BODY_BYTES = 4 * 1024;
const TOKEN_VALID_MS = 5 * 60 * 1000;
const PENDING_TTL_DAYS = 2;
const rateLimited = createRateLimiter(10, 10 * 60 * 1000);

/** Reads the body as a stream and stops as soon as the limit is exceeded. */
async function readLimited(request: Request, max: number): Promise<string | null> {
  if (!request.body) return "";
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > max) {
      await reader.cancel().catch(() => undefined);
      return null;
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString("utf8");
}

function json(body: { ok: false; error: string }, status: number): Response {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

/** Token route for browser-direct MP3 uploads to the private Blob store. */
export async function POST(request: Request): Promise<Response> {
  if (isLocalStorage()) return json({ ok: false, error: "Not found." }, 404);
  if (crossOrigin(request)) {
    return json({ ok: false, error: "Request not allowed." }, 403);
  }
  const declared = Number(request.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) {
    return json({ ok: false, error: "Request not allowed." }, 400);
  }
  if (rateLimited(clientIp(request))) {
    return json({ ok: false, error: "Too many uploads. Please try again later." }, 429);
  }

  let body: HandleUploadBody;
  try {
    const text = await readLimited(request, MAX_BODY_BYTES);
    if (text === null) throw new Error("too large");
    body = JSON.parse(text) as HandleUploadBody;
  } catch {
    return json({ ok: false, error: "Invalid request." }, 400);
  }
  // Only token generation is served. Completion callbacks are not used.
  if (!body || typeof body !== "object" || body.type !== "blob.generate-client-token") {
    return json({ ok: false, error: "Invalid request." }, 400);
  }

  try {
    const result = await handleUpload({
      request,
      body,
      onBeforeGenerateToken: async (pathname) => {
        if (typeof pathname !== "string" || !UPLOAD_PATHNAME_RE.test(pathname)) {
          throw new Error("Pathname not allowed");
        }
        return {
          allowedContentTypes: [...DEMO_AUDIO_CONTENT_TYPES],
          maximumSizeInBytes: DEMO_AUDIO_MAX_BYTES,
          addRandomSuffix: false,
          allowOverwrite: false,
          validUntil: Date.now() + TOKEN_VALID_MS,
          ttlDays: PENDING_TTL_DAYS,
          tokenPayload: null,
        };
      },
    });
    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return json({ ok: false, error: "Upload not allowed." }, 400);
  }
}
