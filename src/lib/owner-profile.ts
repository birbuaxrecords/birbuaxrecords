import "server-only";

import { OWNER_PROFILE_PATH } from "@/lib/admin-types";
import { getJson, putJson } from "@/lib/storage";
import { isValidEmail } from "@/lib/submissions";

/**
 * Built-in owner data, split in two objects so that a details edit can never
 * overwrite credentials and a password change can never overwrite details:
 *  - owner/profile.json:     { name, email?, updatedAt }
 *  - owner/credentials.json: { passwordHash, sessionVersion, updatedAt }
 * Storage access and strict shape validation only; hashing lives in users.ts.
 *
 * Absent object: the environment values apply. Present but invalid object:
 * fail closed (see OwnerState.invalid); only an ADMIN_RECOVERY=1 env login works.
 * The earlier single-file shape (passwordHash or sessionVersion inside
 * profile.json) is not migrated: unknown keys make the profile invalid.
 */
export const OWNER_CREDENTIALS_PATH = "owner/credentials.json";

export type OwnerProfile = {
  name: string;
  email?: string;
  updatedAt: string;
};

export type OwnerCredentials = {
  passwordHash: string;
  sessionVersion: number;
  updatedAt: string;
};

export type OwnerState = {
  profile: OwnerProfile | null;
  credentials: OwnerCredentials | null;
  invalid: { profile: boolean; credentials: boolean };
};

export class OwnerDataInvalidError extends Error {
  constructor(what: "profile" | "credentials") {
    super(`Owner ${what} is present but invalid`);
    this.name = "OwnerDataInvalidError";
  }
}

export const OWNER_NAME_MAX = 80;
export const OWNER_DEFAULT_NAME = "Owner";

// scrypt$<N>$<r>$<p>$<salt b64>$<key b64>, as written by users.ts hashPassword.
const HASH_RE = /^scrypt\$\d{1,6}\$\d{1,3}\$\d{1,2}\$[A-Za-z0-9+/]+={0,2}\$[A-Za-z0-9+/]+={0,2}$/;

function onlyKeys(o: Record<string, unknown>, allowed: string[]): boolean {
  return Object.keys(o).every((k) => allowed.includes(k));
}

function isRecord(raw: unknown): raw is Record<string, unknown> {
  return typeof raw === "object" && raw !== null && !Array.isArray(raw);
}

export function parseOwnerProfile(raw: unknown): OwnerProfile | null {
  if (!isRecord(raw) || !onlyKeys(raw, ["name", "email", "updatedAt"])) return null;
  const { name, email, updatedAt } = raw;
  if (typeof name !== "string" || name.length < 1 || name.length > OWNER_NAME_MAX) return null;
  if (name !== name.trim()) return null;
  if (email !== undefined && (!isValidEmail(email) || email !== email.toLowerCase())) return null;
  if (typeof updatedAt !== "string" || updatedAt.length > 64) return null;
  return { name, ...(email !== undefined ? { email: email as string } : {}), updatedAt };
}

export function parseOwnerCredentials(raw: unknown): OwnerCredentials | null {
  if (!isRecord(raw) || !onlyKeys(raw, ["passwordHash", "sessionVersion", "updatedAt"])) return null;
  const { passwordHash, sessionVersion, updatedAt } = raw;
  if (typeof passwordHash !== "string" || passwordHash.length > 512 || !HASH_RE.test(passwordHash)) {
    return null;
  }
  if (!Number.isSafeInteger(sessionVersion) || (sessionVersion as number) < 0) return null;
  if (typeof updatedAt !== "string" || updatedAt.length > 64) return null;
  return { passwordHash, sessionVersion: sessionVersion as number, updatedAt };
}

type Read<T> = { status: "absent" } | { status: "ok"; value: T } | { status: "invalid" };

async function readChecked<T>(
  pathname: string,
  what: string,
  parse: (raw: unknown) => T | null,
): Promise<Read<T>> {
  let raw: unknown;
  try {
    raw = await getJson<unknown>(pathname);
  } catch (err) {
    // Corrupt JSON is "invalid"; real storage errors propagate so callers fail closed.
    if (!(err instanceof SyntaxError)) throw err;
    console.error(`SECURITY: owner ${what} is not valid JSON. Owner login is disabled except ADMIN_RECOVERY=1.`);
    return { status: "invalid" };
  }
  if (raw === null) return { status: "absent" };
  const value = parse(raw);
  if (value === null) {
    console.error(`SECURITY: owner ${what} has an invalid shape. Owner login is disabled except ADMIN_RECOVERY=1.`);
    return { status: "invalid" };
  }
  return { status: "ok", value };
}

/** Both owner objects. Invalid ones are flagged, not thrown; callers decide. */
export async function readOwnerState(): Promise<OwnerState> {
  const [p, c] = await Promise.all([
    readChecked(OWNER_PROFILE_PATH, "profile", parseOwnerProfile),
    readChecked(OWNER_CREDENTIALS_PATH, "credentials", parseOwnerCredentials),
  ]);
  return {
    profile: p.status === "ok" ? p.value : null,
    credentials: c.status === "ok" ? c.value : null,
    invalid: { profile: p.status === "invalid", credentials: c.status === "invalid" },
  };
}

/** Profile or null when absent. Throws OwnerDataInvalidError when present but invalid. */
export async function readOwnerProfile(): Promise<OwnerProfile | null> {
  const r = await readChecked(OWNER_PROFILE_PATH, "profile", parseOwnerProfile);
  if (r.status === "invalid") throw new OwnerDataInvalidError("profile");
  return r.status === "ok" ? r.value : null;
}

/** Credentials or null when absent. Throws OwnerDataInvalidError when present but invalid. */
export async function readOwnerCredentials(): Promise<OwnerCredentials | null> {
  const r = await readChecked(OWNER_CREDENTIALS_PATH, "credentials", parseOwnerCredentials);
  if (r.status === "invalid") throw new OwnerDataInvalidError("credentials");
  return r.status === "ok" ? r.value : null;
}

export async function writeOwnerProfile(profile: OwnerProfile): Promise<void> {
  await putJson(OWNER_PROFILE_PATH, profile, { overwrite: true });
}

export async function writeOwnerCredentials(credentials: OwnerCredentials): Promise<void> {
  await putJson(OWNER_CREDENTIALS_PATH, credentials, { overwrite: true });
}
