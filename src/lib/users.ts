import "server-only";

import {
  randomBytes,
  randomUUID,
  scrypt as scryptCb,
  timingSafeEqual,
  type ScryptOptions,
} from "node:crypto";
import {
  ADMIN_ROLES,
  BUILTIN_OWNER_ID,
  BUILTIN_OWNER_LOGIN,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  type AdminRole,
  type AdminUser,
} from "@/lib/admin-types";
import { deleteObjects, getJson, listObjects, putJson } from "@/lib/storage";
import { isValidEmail } from "@/lib/submissions";

// ---------------------------------------------------------------------------
// Password hashing: scrypt, params encoded in the hash so they can change later.
// Format: scrypt$<N>$<r>$<p>$<salt b64>$<key b64>
// ---------------------------------------------------------------------------

const SCRYPT_N = 2 ** 15;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const KEY_LEN = 64;
const SALT_LEN = 16;
// scrypt needs about 128 * N * r bytes (32 MiB here); the Node default limit is
// exactly that, so give it headroom.
const SCRYPT_MAXMEM = 128 * 1024 * 1024;
// Bounds applied to parameters read back from storage.
const MAX_N = 2 ** 17;
const MAX_R = 16;
const MAX_P = 4;

function scryptAsync(
  password: string,
  salt: Buffer,
  keylen: number,
  options: ScryptOptions,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scryptCb(password.normalize("NFKC"), salt, keylen, options, (err, key) =>
      err ? reject(err) : resolve(key),
    );
  });
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(SALT_LEN);
  const key = await scryptAsync(password, salt, KEY_LEN, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
    maxmem: SCRYPT_MAXMEM,
  });
  return [
    "scrypt",
    SCRYPT_N,
    SCRYPT_R,
    SCRYPT_P,
    salt.toString("base64"),
    key.toString("base64"),
  ].join("$");
}

/** Constant-time check against an encoded hash. Malformed hashes never match. */
export async function verifyPasswordHash(
  password: string,
  encoded: string,
): Promise<boolean> {
  const parts = encoded.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;
  const N = Number(parts[1]);
  const r = Number(parts[2]);
  const p = Number(parts[3]);
  if (
    !Number.isInteger(N) || N < 2 || N > MAX_N || (N & (N - 1)) !== 0 ||
    !Number.isInteger(r) || r < 1 || r > MAX_R ||
    !Number.isInteger(p) || p < 1 || p > MAX_P
  ) {
    return false;
  }
  const salt = Buffer.from(parts[4], "base64");
  const expected = Buffer.from(parts[5], "base64");
  if (salt.length < 8 || expected.length < 16 || expected.length > 128) return false;
  const actual = await scryptAsync(password, salt, expected.length, {
    N,
    r,
    p,
    maxmem: SCRYPT_MAXMEM,
  });
  return timingSafeEqual(actual, expected);
}

let dummyHash: Promise<string> | null = null;

/** Burn the same scrypt work as a real check, for unknown logins (timing parity). */
export async function verifyDummyPassword(password: string): Promise<void> {
  dummyHash ??= hashPassword(randomBytes(16).toString("hex"));
  await verifyPasswordHash(password, await dummyHash);
}

// ---------------------------------------------------------------------------
// Users (private JSON at users/<uuid>.json)
// ---------------------------------------------------------------------------

type StoredUser = {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  passwordHash: string;
  createdAt: string;
  lastLoginAt?: string;
  sessionVersion: number;
};

export type UserResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

const ROOT = "users/";
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const PATH_RE =
  /^users\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\.json$/;
const NAME_MAX = 80;

const BUILTIN_OWNER: AdminUser = {
  id: BUILTIN_OWNER_ID,
  name: "Owner",
  email: BUILTIN_OWNER_LOGIN,
  role: "owner",
  createdAt: new Date(0).toISOString(),
  builtin: true,
};

export function isValidUserId(id: unknown): id is string {
  return typeof id === "string" && UUID_RE.test(id);
}

export function isAdminRole(role: unknown): role is AdminRole {
  return typeof role === "string" && (ADMIN_ROLES as readonly string[]).includes(role);
}

export function builtinOwner(): AdminUser {
  return { ...BUILTIN_OWNER };
}

function pathFor(id: string): string {
  return `${ROOT}${id}.json`;
}

/** Last sign in time lives outside users/ so listing users never sees it. */
function loginPathFor(id: string): string {
  return `user-logins/${id}.json`;
}

function toPublic(u: StoredUser): AdminUser {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    createdAt: u.createdAt,
    ...(u.lastLoginAt ? { lastLoginAt: u.lastLoginAt } : {}),
  };
}

async function readStored(id: string): Promise<StoredUser | null> {
  if (!isValidUserId(id)) return null;
  const u = await getJson<StoredUser>(pathFor(id));
  if (!u || typeof u.passwordHash !== "string" || !isAdminRole(u.role)) return null;
  // Identity comes from the pathname, not the content.
  return { ...u, id, sessionVersion: Number.isInteger(u.sessionVersion) ? u.sessionVersion : 0 };
}

async function allStored(): Promise<StoredUser[]> {
  const { objects } = await listObjects(ROOT, 1);
  const ids = objects
    .map((o) => PATH_RE.exec(o.pathname)?.[1])
    .filter((id): id is string => !!id);
  const users = await Promise.all(ids.map((id) => readStored(id).catch(() => null)));
  return users.filter((u): u is StoredUser => u !== null);
}

/** Stored user including password hash and sessionVersion. For lib/auth only. */
export async function getStoredUserForAuth(
  id: string,
): Promise<{ user: AdminUser; passwordHash: string; sessionVersion: number } | null> {
  const u = await readStored(id);
  return u
    ? { user: toPublic(u), passwordHash: u.passwordHash, sessionVersion: u.sessionVersion }
    : null;
}

/** Same as findUserByEmail but with the hash. For lib/auth only. */
export async function findStoredUserForAuth(
  email: string,
): Promise<{ user: AdminUser; passwordHash: string; sessionVersion: number } | null> {
  const normalized = normalizeEmail(email);
  const u = (await allStored()).find((x) => x.email === normalized);
  return u
    ? { user: toPublic(u), passwordHash: u.passwordHash, sessionVersion: u.sessionVersion }
    : null;
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function checkPassword(password: unknown): string | null {
  if (typeof password !== "string") return "Password is required.";
  if (password.length < PASSWORD_MIN_LENGTH) {
    return `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`;
  }
  if (password.length > PASSWORD_MAX_LENGTH) {
    return `Password must be at most ${PASSWORD_MAX_LENGTH} characters.`;
  }
  return null;
}

function fail(field: string, error: string): { ok: false; error: string; fieldErrors: Record<string, string> } {
  return { ok: false, error, fieldErrors: { [field]: error } };
}

async function lastLogin(id: string): Promise<string | undefined> {
  const v = await getJson<{ at?: unknown }>(loginPathFor(id)).catch(() => null);
  return typeof v?.at === "string" ? v.at : undefined;
}

export async function listUsers(): Promise<AdminUser[]> {
  const stored = await Promise.all(
    (await allStored()).map(async (u) => {
      const at = (await lastLogin(u.id)) ?? u.lastLoginAt;
      return toPublic(at ? { ...u, lastLoginAt: at } : u);
    }),
  );
  stored.sort((a, b) =>
    a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : a.id < b.id ? -1 : 1,
  );
  return [builtinOwner(), ...stored];
}

export async function getUser(id: string): Promise<AdminUser | null> {
  if (id === BUILTIN_OWNER_ID) return builtinOwner();
  const u = await readStored(id);
  return u ? toPublic(u) : null;
}

export async function findUserByEmail(email: string): Promise<AdminUser | null> {
  if (typeof email !== "string") return null;
  const found = await findStoredUserForAuth(email);
  return found?.user ?? null;
}

// Email uniqueness is checked by scanning users/ before writing. Two truly
// simultaneous creates for the same address could both succeed; account
// creation is owner-only and rare, so this is accepted.
export async function createUser(input: {
  name: string;
  email: string;
  role: AdminRole;
  password: string;
}): Promise<UserResult<AdminUser>> {
  const name = typeof input.name === "string" ? input.name.trim() : "";
  if (name.length < 1 || name.length > NAME_MAX) {
    return fail("name", `Name must be 1 to ${NAME_MAX} characters.`);
  }
  const email = typeof input.email === "string" ? normalizeEmail(input.email) : "";
  if (!isValidEmail(email)) return fail("email", "Enter a valid email address.");
  if (!isAdminRole(input.role)) return fail("role", "Choose a valid role.");
  const pwError = checkPassword(input.password);
  if (pwError) return fail("password", pwError);

  if (await findStoredUserForAuth(email)) {
    return fail("email", "A user with this email already exists.");
  }
  const user: StoredUser = {
    id: randomUUID(),
    name,
    email,
    role: input.role,
    passwordHash: await hashPassword(input.password),
    createdAt: new Date().toISOString(),
    sessionVersion: 1,
  };
  await putJson(pathFor(user.id), user, { overwrite: false });
  return { ok: true, value: toPublic(user) };
}

export async function updateUserRole(
  id: string,
  role: AdminRole,
): Promise<UserResult<AdminUser>> {
  if (id === BUILTIN_OWNER_ID) return { ok: false, error: "The built-in owner cannot be changed." };
  if (!isAdminRole(role)) return { ok: false, error: "Choose a valid role." };
  const u = await readStored(id);
  if (!u) return { ok: false, error: "User not found." };
  if (u.role === role) return { ok: true, value: toPublic(u) };
  // Role is not part of the session fingerprint: the role is read from storage
  // on every request, so a demoted user loses access at once.
  const next: StoredUser = { ...u, role };
  await putJson(pathFor(id), next, { overwrite: true });
  return { ok: true, value: toPublic(next) };
}

export async function setUserPassword(
  id: string,
  password: string,
): Promise<UserResult<null>> {
  if (id === BUILTIN_OWNER_ID) {
    return { ok: false, error: "The built-in owner password is set in the environment." };
  }
  const pwError = checkPassword(password);
  if (pwError) return fail("password", pwError);
  const u = await readStored(id);
  if (!u) return { ok: false, error: "User not found." };
  const next: StoredUser = {
    ...u,
    passwordHash: await hashPassword(password),
    sessionVersion: u.sessionVersion + 1,
  };
  await putJson(pathFor(id), next, { overwrite: true });
  return { ok: true, value: null };
}

export async function deleteUser(id: string): Promise<UserResult<null>> {
  if (id === BUILTIN_OWNER_ID) return { ok: false, error: "The built-in owner cannot be deleted." };
  if (!isValidUserId(id)) return { ok: false, error: "User not found." };
  if (!(await readStored(id))) return { ok: false, error: "User not found." };
  await deleteObjects([pathFor(id), loginPathFor(id)]);
  return { ok: true, value: null };
}

/**
 * Best effort: callers should not fail a sign in when this throws.
 * Written to its own object so a sign in never rewrites the user record (a
 * read-modify-write here could roll back a concurrent role change, password
 * reset or delete).
 */
export async function recordLogin(id: string): Promise<void> {
  if (id === BUILTIN_OWNER_ID || !isValidUserId(id)) return;
  await putJson(loginPathFor(id), { at: new Date().toISOString() }, { overwrite: true });
}

/** True when the password matches the stored user's hash. False for unknown or built-in ids. */
export async function verifyUserPassword(id: string, password: string): Promise<boolean> {
  const u = await readStored(id);
  if (!u) {
    await verifyDummyPassword(password);
    return false;
  }
  return verifyPasswordHash(password, u.passwordHash);
}
