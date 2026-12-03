import {
  DEMO_AUDIO_MAX_BYTES,
  DEMO_AUDIO_PENDING_PREFIX,
  DEMO_UPLOAD_LOCAL_URL,
  DEMO_UPLOAD_URL,
  type DemoUploadMode,
} from "@/lib/submission-types";

const MULTIPART_FROM = 8 * 1024 * 1024;

export const AUDIO_HINT = "MP3, up to 30 MB.";
export const NOT_MP3_ERROR = "Please choose an MP3 file.";
export const TOO_BIG_ERROR =
  "This file is over 30 MB. Please send a smaller MP3 or share a link instead.";

/** Returns an error message, or null when the file is an acceptable MP3. */
export function checkDemoAudio(file: File): string | null {
  const okName = /\.mp3$/i.test(file.name);
  const okType = file.type === "" || /^audio\/(mpeg|mp3)$/i.test(file.type);
  if (!okName || !okType) return NOT_MP3_ERROR;
  if (file.size > DEMO_AUDIO_MAX_BYTES) return TOO_BIG_ERROR;
  if (file.size === 0) return NOT_MP3_ERROR;
  return null;
}

export function formatBytes(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function randomId() {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export const UPLOAD_FAILED =
  "The MP3 could not be uploaded. Check your connection and try again.";

export class DemoUploadError extends Error {}

function uploadLocal(
  file: File,
  onProgress: (percent: number) => void,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", DEMO_UPLOAD_LOCAL_URL);
    xhr.setRequestHeader("Content-Type", "audio/mpeg");
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && e.total > 0) {
        onProgress(Math.min(99, Math.round((e.loaded / e.total) * 100)));
      }
    };
    xhr.onerror = () => reject(new DemoUploadError(UPLOAD_FAILED));
    xhr.onabort = () => reject(new DemoUploadError(UPLOAD_FAILED));
    xhr.onload = () => {
      let data: { ok?: boolean; pathname?: string; error?: string } | null =
        null;
      try {
        data = JSON.parse(xhr.responseText);
      } catch {
        data = null;
      }
      if (xhr.status >= 200 && xhr.status < 300 && data?.ok && data.pathname) {
        onProgress(100);
        resolve(data.pathname);
      } else if (xhr.status === 413) {
        reject(new DemoUploadError(TOO_BIG_ERROR));
      } else {
        reject(new DemoUploadError(data?.error || UPLOAD_FAILED));
      }
    };
    xhr.send(file);
  });
}

/**
 * Uploads the MP3 and resolves to its pending pathname, which is then posted
 * with the demo as fields.audioPath. Rejects with a DemoUploadError whose
 * message is safe to show.
 */
export async function uploadDemoAudio(
  file: File,
  mode: DemoUploadMode,
  onProgress: (percent: number) => void,
): Promise<string> {
  onProgress(0);
  if (mode === "local") return uploadLocal(file, onProgress);
  try {
    const { upload } = await import("@vercel/blob/client");
    const result = await upload(
      `${DEMO_AUDIO_PENDING_PREFIX}${randomId()}.mp3`,
      file,
      {
        access: "private",
        handleUploadUrl: DEMO_UPLOAD_URL,
        contentType: "audio/mpeg",
        multipart: file.size > MULTIPART_FROM,
        onUploadProgress: ({ percentage }) =>
          onProgress(Math.min(100, Math.round(percentage))),
      },
    );
    return result.pathname;
  } catch {
    throw new DemoUploadError(UPLOAD_FAILED);
  }
}
