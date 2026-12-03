import "server-only";

import { DEMO_AUDIO_PENDING_PREFIX } from "@/lib/submission-types";

/**
 * Pathname a client may ask a token for (before Blob adds its random suffix).
 * Strictly under demo-audio/pending/, so a client can never write users/ or
 * submissions/ objects.
 */
export const UPLOAD_PATHNAME_RE = new RegExp(
  `^${DEMO_AUDIO_PENDING_PREFIX}[0-9a-f]{32}\\.mp3$`,
);

/**
 * Pathname of an uploaded, unclaimed file. The token route and the local route
 * both use exactly 32 lowercase hex characters and no random suffix, so a
 * single token can only ever write this one object (no overwrite).
 */
export const PENDING_PATH_RE = new RegExp(
  `^${DEMO_AUDIO_PENDING_PREFIX}[0-9a-f]{32}\\.mp3$`,
);

export function isPendingAudioPath(value: unknown): value is string {
  return typeof value === "string" && PENDING_PATH_RE.test(value);
}

export function finalAudioPath(submissionId: string): string {
  return `demo-audio/${submissionId}.mp3`;
}

/** Keep letters, digits and a few safe punctuation marks; max 120 characters. */
export function sanitizeAudioName(value: string): string {
  const cleaned = value
    .normalize("NFC")
    .replace(/[^\p{L}\p{N} ._()'&,+-]/gu, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120)
    .trim();
  return cleaned || "demo.mp3";
}

const BITRATES: Record<string, number[]> = {
  // kbps, index 1..14. Keys: "<version>-<layer>" (version 1 = MPEG1, 2 = MPEG2/2.5)
  "1-1": [32, 64, 96, 128, 160, 192, 224, 256, 288, 320, 352, 384, 416, 448],
  "1-2": [32, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320, 384],
  "1-3": [32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320],
  "2-1": [32, 48, 56, 64, 80, 96, 112, 128, 144, 160, 176, 192, 224, 256],
  "2-2": [8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160],
  "2-3": [8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160],
};
const SAMPLE_RATES: Record<number, number[]> = {
  3: [44100, 48000, 32000], // MPEG1
  2: [22050, 24000, 16000], // MPEG2
  0: [11025, 12000, 8000], // MPEG2.5
};

/** Frame length in bytes for a valid MPEG audio frame header, else null. */
export function mpegFrameLength(b: Uint8Array): number | null {
  if (b.length < 4 || b[0] !== 0xff || (b[1] & 0xe0) !== 0xe0) return null;
  const versionBits = (b[1] >> 3) & 3; // 1 is reserved
  const layerBits = (b[1] >> 1) & 3; // 0 is reserved
  const bitrateIdx = (b[2] >> 4) & 15;
  const rateIdx = (b[2] >> 2) & 3;
  const padding = (b[2] >> 1) & 1;
  if (versionBits === 1 || layerBits === 0) return null;
  if (bitrateIdx === 0 || bitrateIdx === 15 || rateIdx === 3) return null;
  const layer = 4 - layerBits; // bits 11 = layer I, 10 = II, 01 = III
  const mpeg1 = versionBits === 3;
  const kbps = BITRATES[`${mpeg1 ? 1 : 2}-${layer}`][bitrateIdx - 1];
  const rate = SAMPLE_RATES[versionBits][rateIdx];
  const bitrate = kbps * 1000;
  if (layer === 1) return (Math.floor((12 * bitrate) / rate) + padding) * 4;
  const coef = layer === 3 && !mpeg1 ? 72 : 144;
  return Math.floor((coef * bitrate) / rate) + padding;
}

const MAX_ID3_TAG_BYTES = 8 * 1024 * 1024;

/**
 * Structural MP3 check reading only the bytes it needs: an optional ID3v2 tag
 * (synchsafe size, skipped), then a valid MPEG frame header, then a second
 * valid header exactly one frame length later (unless the file ends there).
 */
export async function verifyMp3(
  size: number,
  read: (start: number, length: number) => Promise<Uint8Array>,
): Promise<boolean> {
  let offset = 0;
  const head = await read(0, 10);
  if (head.length >= 3 && head[0] === 0x49 && head[1] === 0x44 && head[2] === 0x33) {
    if (head.length < 10) return false;
    if ((head[6] | head[7] | head[8] | head[9]) & 0x80) return false;
    const tag = (head[6] << 21) | (head[7] << 14) | (head[8] << 7) | head[9];
    const footer = head[5] & 0x10 ? 10 : 0;
    if (tag > MAX_ID3_TAG_BYTES) return false;
    offset = 10 + tag + footer;
  }
  if (offset + 4 > size) return false;
  const first = await read(offset, 4);
  const length = mpegFrameLength(first);
  if (!length) return false;
  const next = offset + length;
  if (next === size) return true;
  if (next + 4 > size) return false;
  return mpegFrameLength(await read(next, 4)) !== null;
}

/** True when a string has an unpaired UTF-16 surrogate. */
export function hasLoneSurrogate(value: string): boolean {
  return /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/.test(value);
}

/** Read up to n bytes from a stream, then cancel it. */
export async function readFirstBytes(
  stream: ReadableStream<Uint8Array>,
  n: number,
): Promise<Uint8Array> {
  const reader = stream.getReader();
  const out = new Uint8Array(n);
  let got = 0;
  try {
    while (got < n) {
      const { done, value } = await reader.read();
      if (done) break;
      const take = Math.min(value.byteLength, n - got);
      out.set(value.subarray(0, take), got);
      got += take;
    }
  } finally {
    await reader.cancel().catch(() => undefined);
  }
  return out.subarray(0, got);
}

export type ByteRange = { start: number; end: number };

/**
 * Parse a single-range "Range: bytes=a-b" header against a known size.
 * null: no usable range (serve the whole file); "unsatisfiable": answer 416.
 * Multi-range and malformed headers are ignored, which RFC 9110 allows.
 */
export function parseRange(
  header: string | null,
  size: number,
): ByteRange | "unsatisfiable" | null {
  if (!header) return null;
  const m = /^bytes=(\d{0,15})-(\d{0,15})$/.exec(header.trim());
  if (!m || (m[1] === "" && m[2] === "")) return null;
  if (size <= 0) return "unsatisfiable";
  if (m[1] === "") {
    const suffix = Number(m[2]);
    if (suffix === 0) return "unsatisfiable";
    return { start: Math.max(0, size - suffix), end: size - 1 };
  }
  const start = Number(m[1]);
  // A reversed range is invalid: ignore it and serve the whole file.
  if (m[2] !== "" && Number(m[2]) < start) return null;
  if (start >= size) return "unsatisfiable";
  const end = m[2] === "" ? size - 1 : Math.min(Number(m[2]), size - 1);
  return { start, end };
}

/** Same-origin check: reject a mismatching Origin or a cross-site fetch. */
export function crossOrigin(request: Request): boolean {
  if (request.headers.get("sec-fetch-site") === "cross-site") return true;
  const origin = request.headers.get("origin");
  if (origin === null) return false;
  try {
    return new URL(origin).origin !== new URL(request.url).origin;
  } catch {
    return true;
  }
}

export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  return (
    forwarded?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown"
  );
}

/**
 * Best-effort per-IP limiter held in instance memory (same caveats as the one
 * in /api/submissions: per warm instance, reset on cold start).
 */
export function createRateLimiter(limit: number, windowMs: number) {
  const hits = new Map<string, number[]>();
  return (ip: string): boolean => {
    const now = Date.now();
    const recent = (hits.get(ip) ?? []).filter((t) => now - t < windowMs);
    if (recent.length >= limit) {
      hits.set(ip, recent);
      return true;
    }
    recent.push(now);
    hits.set(ip, recent);
    if (hits.size > 5000) {
      for (const [key, times] of hits) {
        if (times.every((t) => now - t >= windowMs)) hits.delete(key);
      }
    }
    return false;
  };
}

/**
 * Loopback check for the dev-only local upload route. Next route handlers do
 * not expose the socket address, so this uses the Host header and any
 * forwarding headers. Local mode is already impossible on Vercel and in
 * production; this only narrows a dev server that is exposed on a network.
 */
export function isLoopbackRequest(request: Request): boolean {
  let host: string;
  try {
    host = new URL(request.url).hostname;
  } catch {
    return false;
  }
  const hostHeader = (request.headers.get("host") ?? "").replace(/:\d+$/, "");
  const isLoopbackName = (h: string) =>
    h === "localhost" || h === "127.0.0.1" || h === "[::1]" || h === "::1";
  if (!isLoopbackName(host) || (hostHeader && !isLoopbackName(hostHeader))) return false;
  const fwd = request.headers.get("x-forwarded-for") ?? request.headers.get("x-real-ip");
  if (!fwd) return true;
  return fwd.split(",").every((raw) => {
    const ip = raw.trim().toLowerCase();
    return ip === "::1" || ip === "127.0.0.1" || ip.startsWith("127.") || ip.startsWith("::ffff:127.");
  });
}
