import { requireAdmin } from "@/lib/auth";
import { finalAudioExt, parseRange } from "@/lib/demo-audio";
import { getStream } from "@/lib/storage";
import { getSubmission, isValidSubmissionId } from "@/lib/submissions";
import { DEMO_AUDIO_FORMATS, type DemoAudioExt } from "@/lib/submission-types";

function notFound(): Response {
  return new Response("Not found", {
    status: 404,
    headers: { "Cache-Control": "private, no-store" },
  });
}

/** Safe ASCII fallback plus an RFC 5987 UTF-8 filename built from the artist name. */
function contentDisposition(artist: string, ext: DemoAudioExt, attachment: boolean): string {
  const kind = attachment ? "attachment" : "inline";
  try {
    const base = artist
      .toWellFormed()
      .normalize("NFC")
      .replace(/[\u0000-\u001f\u007f"\\/:*?<>|;%]/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 80)
      .toWellFormed();
    const utf8 = `${base || "demo"} - demo.${ext}`;
    const ascii = `${base.replace(/[^\x20-\x7e]/g, "").trim() || "demo"} - demo.${ext}`;
    const encoded = encodeURIComponent(utf8).replace(
      /['()*]/g,
      (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`,
    );
    return `${kind}; filename="${ascii}"; filename*=UTF-8''${encoded}`;
  } catch {
    return `${kind}; filename="demo.${ext}"`;
  }
}

export async function GET(
  request: Request,
  ctx: { params: Promise<{ id: string }> },
): Promise<Response> {
  await requireAdmin();
  const { id } = await ctx.params;
  if (!isValidSubmissionId(id)) return notFound();

  const submission = await getSubmission(id);
  if (!submission || submission.kind !== "demo") return notFound();
  const audio = submission.fields.audio;
  // The path must equal one derived from the id; stored content is not trusted.
  const ext = audio ? finalAudioExt(id, audio.pathname) : null;
  if (!audio || !ext) return notFound();

  const range = parseRange(request.headers.get("range"), audio.size);
  if (range === "unsatisfiable") {
    return new Response(null, {
      status: 416,
      headers: {
        "Content-Range": `bytes */${audio.size}`,
        "Cache-Control": "private, no-store",
      },
    });
  }

  const download = new URL(request.url).searchParams.get("download") === "1";
  let result;
  try {
    result = await getStream(audio.pathname, range ? { range } : {});
  } catch {
    return new Response("Could not load the audio.", {
      status: 500,
      headers: { "Cache-Control": "private, no-store" },
    });
  }
  if (!result) return notFound();

  const headers = new Headers({
    "Content-Type": DEMO_AUDIO_FORMATS[ext].serve,
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": "private, no-store",
    "Accept-Ranges": "bytes",
    "Content-Security-Policy": "default-src 'none'; sandbox",
    "Content-Disposition": contentDisposition(submission.fields.artist, ext, download),
  });
  if (result.contentLength !== null) {
    headers.set("Content-Length", String(result.contentLength));
  }
  if (result.contentRange) headers.set("Content-Range", result.contentRange);
  return new Response(result.stream, { status: result.status, headers });
}
