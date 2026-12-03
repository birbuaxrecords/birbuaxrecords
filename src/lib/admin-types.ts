/**
 * Shared contract for admin users, sessions and the admin shell.
 * Owned by the main session: implementation agents import from here and do not edit it.
 */

/** owner: everything, including managing users. editor: review and manage submissions only. */
export type AdminRole = "owner" | "editor";

export const ADMIN_ROLES: readonly AdminRole[] = ["owner", "editor"] as const;

/**
 * The built-in owner account comes from environment variables, not storage.
 * It always exists, cannot be deleted or edited in the UI, and is the recovery login.
 * Sign in with login name "admin" and ADMIN_PASSWORD.
 */
export const BUILTIN_OWNER_ID = "builtin-owner";
export const BUILTIN_OWNER_LOGIN = "admin";

/** A stored admin user as shown in the UI. Never includes the password hash. */
export type AdminUser = {
  id: string; // "builtin-owner" or a UUID
  name: string;
  email: string; // login identifier for stored users (lowercased)
  role: AdminRole;
  createdAt: string; // ISO 8601
  lastLoginAt?: string; // ISO 8601
  builtin?: boolean; // true only for the env owner
};

/** The signed-in user, available to every admin page via getSessionUser()/requireAdmin(). */
export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  builtin: boolean;
};

/** Counts for the sidebar and overview. */
export type SubmissionCounts = {
  demo: { total: number; new: number };
  contact: { total: number; new: number };
  truncated: boolean; // true when counts are capped by the list scan limit
};

/** Password rules enforced on the server; the UI shows them as hints. */
export const PASSWORD_MIN_LENGTH = 12;
export const PASSWORD_MAX_LENGTH = 128;

/** Result shape for form actions used with useActionState. */
export type FormActionState =
  | { ok: true; message?: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string> }
  | null;
