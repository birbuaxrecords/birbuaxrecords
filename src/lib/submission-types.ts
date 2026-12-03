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
  pathname: string; // storage pathname after claim: "demo-audio/<submissionId>.mp3"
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
export const DEMO_AUDIO_MAX_BYTES = 30 * 1024 * 1024;
export const DEMO_AUDIO_CONTENT_TYPES = ["audio/mpeg", "audio/mp3"] as const;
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
