import {
  DEMO_AUDIO_EXTS,
  DEMO_AUDIO_FORMATS,
  DEMO_AUDIO_MAX_BYTES,
  DEMO_AUDIO_PENDING_PREFIX,
  DEMO_UPLOAD_LOCAL_URL,
  DEMO_UPLOAD_URL,
  type DemoAudioExt,
  type DemoUploadMode,
} from "@/lib/submission-types";

const MULTIPART_FROM = 8 * 1024 * 1024;

export const AUDIO_HINT = "MP3, WAV, M4A, AAC, FLAC, OGG or AIFF, up to 100 MB.";
export const NOT_AUDIO_ERROR =
  "Please choose an audio file (MP3, WAV, M4A, AAC, FLAC, OGG or AIFF).";
export const TOO_BIG_ERROR =
  "This file is over 100 MB. Please send a smaller file or share a link instead.";

/** Lowercased extension of a file name when it is an accepted audio format. */
export function audioExt(name: string): DemoAudioExt | null {
  const m = /\.([a-z0-9]+)$/i.exec(name);
  const ext = m?.[1].toLowerCase();
  return ext && (DEMO_AUDIO_EXTS as string[]).includes(ext)
    ? (ext as DemoAudioExt)
    : null;
}

/** Format label for a stored pathname ("MP3", "FLAC"...), or "Audio". */
export function audioLabel(pathname: string): string {
  const ext = audioExt(pathname);
  return ext ? DEMO_AUDIO_FORMATS[ext].label : "Audio";
}

const GENERIC_TYPE_EXTS: readonly DemoAudioExt[] = ["flac", "aiff", "aif", "opus"];

/** Content-Type sent with the upload. Browsers often get flac and aiff wrong. */
function uploadContentType(file: File, ext: DemoAudioExt): string {
  const format = DEMO_AUDIO_FORMATS[ext];
  if ((format.upload as readonly string[]).includes(file.type)) return file.type;
  return GENERIC_TYPE_EXTS.includes(ext)
    ? "application/octet-stream"
    : format.upload[0];
}

/** Returns an error message, or null when the file is an acceptable audio file. */
export function checkDemoAudio(file: File): string | null {
  // Rely on the extension: file.type is often empty or generic.
  if (!audioExt(file.name)) return NOT_AUDIO_ERROR;
  if (file.size > DEMO_AUDIO_MAX_BYTES) return TOO_BIG_ERROR;
  if (file.size === 0) return NOT_AUDIO_ERROR;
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
  "The audio file could not be uploaded. Check your connection and try again.";

export class DemoUploadError extends Error {}

function uploadLocal(
  file: File,
  ext: DemoAudioExt,
  onProgress: (percent: number) => void,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${DEMO_UPLOAD_LOCAL_URL}?ext=${ext}`);
    xhr.setRequestHeader("Content-Type", uploadContentType(file, ext));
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
 * Uploads the audio file and resolves to its pending pathname, which is then posted
 * with the demo as fields.audioPath. Rejects with a DemoUploadError whose
 * message is safe to show.
 */
export async function uploadDemoAudio(
  file: File,
  mode: DemoUploadMode,
  onProgress: (percent: number) => void,
): Promise<string> {
  const ext = audioExt(file.name);
  if (!ext) throw new DemoUploadError(NOT_AUDIO_ERROR);
  onProgress(0);
  if (mode === "local") return uploadLocal(file, ext, onProgress);
  try {
    const { upload } = await import("@vercel/blob/client");
    const result = await upload(
      `${DEMO_AUDIO_PENDING_PREFIX}${randomId()}.${ext}`,
      file,
      {
        access: "private",
        handleUploadUrl: DEMO_UPLOAD_URL,
        contentType: uploadContentType(file, ext),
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
