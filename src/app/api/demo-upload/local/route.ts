import { randomBytes } from "node:crypto";
import { crossOrigin, isDemoAudioExt, isLoopbackRequest } from "@/lib/demo-audio";
import { isLocalStorage, ObjectTooLargeError, putBinary } from "@/lib/storage";
import {
  DEMO_AUDIO_CONTENT_TYPES,
  DEMO_AUDIO_MAX_BYTES,
  DEMO_AUDIO_PENDING_PREFIX,
} from "@/lib/submission-types";

function json(body: Record<string, unknown>, status: number): Response {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

/** Dev-only audio upload, used when no Blob token exists (local storage mode). */
export async function POST(request: Request): Promise<Response> {
  if (!isLocalStorage()) return json({ ok: false, error: "Not found." }, 404);
  if (!isLoopbackRequest(request)) {
    return json({ ok: false, error: "Request not allowed." }, 403);
  }
  if (crossOrigin(request)) {
    return json({ ok: false, error: "Request not allowed." }, 403);
  }
  const type = (request.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
  const ext = new URL(request.url).searchParams.get("ext");
  if (!isDemoAudioExt(ext)) {
    return json({ ok: false, error: "Unsupported file type." }, 400);
  }
  // Browsers send application/octet-stream for types they do not know. The
  // claim step verifies the real format from the file's bytes.
  if (type !== "application/octet-stream" && !DEMO_AUDIO_CONTENT_TYPES.includes(type)) {
    return json({ ok: false, error: "Unsupported content type." }, 415);
  }
  const declared = Number(request.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > DEMO_AUDIO_MAX_BYTES) {
    return json({ ok: false, error: "File is too large." }, 413);
  }
  if (!request.body) return json({ ok: false, error: "Invalid request." }, 400);

  const pathname = `${DEMO_AUDIO_PENDING_PREFIX}${randomBytes(16).toString("hex")}.${ext}`;
  try {
    await putBinary(pathname, request.body, { maxBytes: DEMO_AUDIO_MAX_BYTES });
    return json({ ok: true, pathname }, 200);
  } catch (err) {
    if (err instanceof ObjectTooLargeError) {
      return json({ ok: false, error: "File is too large." }, 413);
    }
    return json({ ok: false, error: "Upload failed." }, 500);
  }
}

