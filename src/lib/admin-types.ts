/**
 * Shared contract for admin users, sessions and the admin shell.
 * Owned by the main session: implementation agents import from here and do not edit it.
 */

/** owner: everything, including managing users. editor: review and manage submissions only. */
export type AdminRole = "owner" | "editor";

export const ADMIN_ROLES: readonly AdminRole[] = ["owner", "editor"] as const;

/**
 * The built-in owner account always exists and cannot be deleted. It signs in
 * with "admin" (or its profile email). Its name, email and password are edited
 * in the dashboard (see the owner profile block below); until a dashboard
 * password is set, ADMIN_PASSWORD from the environment is used.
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

/**
 * Built-in owner profile, editable in the dashboard (no Vercel needed).
 * Stored in two objects so a details edit can never rewrite credentials:
 * "owner/profile.json" { name, email?, updatedAt } and
 * "owner/credentials.json" { passwordHash, sessionVersion, updatedAt }.
 * A present but invalid object fails closed (only an ADMIN_RECOVERY=1 env login works).
 * - Name and email: when email is set the owner may sign in with it or with "admin".
 * - Password: once a dashboard password is set, ADMIN_PASSWORD stops working,
 *   unless the env var ADMIN_RECOVERY=1 is set in Vercel (emergency recovery only).
 *   Changing it bumps sessionVersion, which signs out other sessions.
 *
 * Server actions (src/app/admin/actions.ts), all owner-only, all return FormActionState:
 * - updateUserDetailsAction(prev, formData{ id, name, email })
 *     id may be BUILTIN_OWNER_ID or a stored user's id. Email must be valid and
 *     unique across stored users and the owner profile. For BUILTIN_OWNER_ID the
 *     email is optional (empty clears it; "admin" login always remains).
 * - changeOwnPasswordAction(prev, formData{ current, next, confirm }) (existing field names)
 *     now also works for the built-in owner (current = dashboard password if set, else ADMIN_PASSWORD).
 * - resetUserPasswordAction(prev, formData{ id, password }) is unchanged and still
 *   refuses BUILTIN_OWNER_ID: the owner changes their own password with current-password proof.
 */
export const OWNER_PROFILE_PATH = "owner/profile.json";

/** Result shape for form actions used with useActionState. */
export type FormActionState =
  | { ok: true; message?: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string> }
  | null;
