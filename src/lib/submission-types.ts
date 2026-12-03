/**
 * Shared contract for form submissions and the admin area.
 * Owned by the main session: implementation agents import from here and do not edit it.
 */

export type SubmissionKind = "demo" | "contact";

export type SubmissionStatus = "new" | "reviewed" | "archived";

export const SUBMISSION_STATUSES: readonly SubmissionStatus[] = [
  "new",
  "reviewed",
  "archived",
] as const;

/** An MP3 attached to a demo, stored privately. Never exposed to the public. */
export type DemoAudio = {
  pathname: string; // storage pathname after claim: "demo-audio/<submissionId>.<ext>" (older demos: .mp3)
  size: number; // bytes
  name: string; // sanitized original file name, display only
};

/** Field names posted by the demo form (src/components/DemoForm.tsx). */
export type DemoFields = {
  name: string; // required
  email: string; // required
  phone?: string;
  artist: string; // required
  genre?: string;
  link?: string; // http(s) URL; a demo needs a link, an uploaded MP3, or both
  socials?: string;
  story?: string;
  audio?: DemoAudio; // set by the server when an uploaded MP3 was claimed
};

/**
 * Demo MP3 uploads. The browser uploads first, then posts the demo with
 * fields.audioPath (the pending pathname returned by the upload) and
 * fields.audioName (the original file name). The server validates, checks the
 * stored object and moves it to "demo-audio/<submissionId>.mp3".
 */
export const DEMO_AUDIO_MAX_BYTES = 100 * 1024 * 1024;

/**
 * Accepted audio formats, keyed by file extension. The extension decides the
 * stored pathname ("<32 hex>.<ext>" pending, "demo-audio/<id>.<ext>" final) and
 * the Content-Type the admin stream sends (`serve`, chosen by the server, never
 * echoed from the client). `upload` lists the Content-Types a browser may
 * declare for the file. The server also verifies the file's magic bytes.
 */
export const DEMO_AUDIO_FORMATS = {
  mp3: { label: "MP3", serve: "audio/mpeg", upload: ["audio/mpeg", "audio/mp3"] },
  m4a: { label: "M4A", serve: "audio/mp4", upload: ["audio/mp4", "audio/x-m4a", "audio/m4a", "audio/aac"] },
  aac: { label: "AAC", serve: "audio/aac", upload: ["audio/aac", "audio/x-aac", "audio/aacp"] },
  wav: { label: "WAV", serve: "audio/wav", upload: ["audio/wav", "audio/x-wav", "audio/wave", "audio/vnd.wave"] },
  flac: { label: "FLAC", serve: "audio/flac", upload: ["audio/flac", "audio/x-flac"] },
  ogg: { label: "OGG", serve: "audio/ogg", upload: ["audio/ogg", "application/ogg"] },
  opus: { label: "OPUS", serve: "audio/ogg", upload: ["audio/ogg", "audio/opus"] },
  aiff: { label: "AIFF", serve: "audio/aiff", upload: ["audio/aiff", "audio/x-aiff"] },
  aif: { label: "AIFF", serve: "audio/aiff", upload: ["audio/aiff", "audio/x-aiff"] },
} as const;
export type DemoAudioExt = keyof typeof DEMO_AUDIO_FORMATS;
export const DEMO_AUDIO_EXTS = Object.keys(DEMO_AUDIO_FORMATS) as DemoAudioExt[];
/** Every Content-Type any format may be uploaded with. */
export const DEMO_AUDIO_CONTENT_TYPES: readonly string[] = [
  ...new Set(Object.values(DEMO_AUDIO_FORMATS).flatMap((f) => [...f.upload])),
];
export const DEMO_AUDIO_PENDING_PREFIX = "demo-audio/pending/";
/** Token route for Vercel Blob client uploads (production). */
export const DEMO_UPLOAD_URL = "/api/demo-upload";
/** Direct upload route, only active in local storage mode (dev). Raw MP3 body, responds { ok, pathname }. */
export const DEMO_UPLOAD_LOCAL_URL = "/api/demo-upload/local";
/** Admin-only streaming URL for a submission's MP3 (supports Range). */
export const adminAudioUrl = (submissionId: string) =>
  `/admin/audio/${submissionId}`;
export type DemoUploadMode = "blob" | "local";

/** Field names posted by the contact form (src/components/ContactForm.tsx). */
export type ContactFields = {
  name: string; // required
  email: string; // required
  phone?: string;
  topic: string; // required, one of the form's topics
  message: string; // required
};

export type Submission =
  | {
      id: string;
      kind: "demo";
      status: SubmissionStatus;
      createdAt: string; // ISO 8601
      fields: DemoFields;
    }
  | {
      id: string;
      kind: "contact";
      status: SubmissionStatus;
      createdAt: string; // ISO 8601
      fields: ContactFields;
    };

/** Body of POST /api/submissions. `website` is a honeypot and must be empty. */
export type SubmissionRequest = {
  kind: SubmissionKind;
  fields: Record<string, string>;
  website?: string;
};

/** Responses of POST /api/submissions. */
export type SubmissionResponse =
  | { ok: true; id: string } // 201
  | { ok: false; error: string }; // 400 invalid, 413 too large, 429 rate limited, 500 storage failure

/** Result shape returned by every admin server action. */
export type ActionResult = { ok: true } | { ok: false; error: string };
