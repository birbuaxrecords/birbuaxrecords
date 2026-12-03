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

/** Field names posted by the demo form (src/components/DemoForm.tsx). */
export type DemoFields = {
  name: string; // required
  email: string; // required
  phone?: string;
  artist: string; // required
  genre?: string;
  link: string; // required, http(s) URL
  socials?: string;
  story?: string;
};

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
