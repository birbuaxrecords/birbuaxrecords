import "server-only";

import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import type { OwnerCredentials, OwnerProfile, OwnerState } from "@/lib/owner-profile";
import {
  BUILTIN_OWNER_ID,
  BUILTIN_OWNER_LOGIN,
  type SessionUser,
} from "@/lib/admin-types";

const OWNER_DEFAULT_NAME = "Owner";

async function readOwnerState(): Promise<OwnerState> {
  const mod = await import("@/lib/owner-profile");
  return mod.readOwnerState();
}

/**
 * What a built-in owner login proved. createSession derives the session
 * fingerprint from this alone and never re-reads storage.
 * - env: ADMIN_PASSWORD, with no dashboard password set.
 * - dashboard: the dashboard password (bound to its sessionVersion and hash).
 * - recovery: ADMIN_PASSWORD under ADMIN_RECOVERY=1 while dashboard credentials
 *   exist or are invalid. Bound to an epoch (credentials sessionVersion, "none"
 *   or "invalid"), so changing the dashboard password revokes these sessions.
 */
export type OwnerProof =
  | { kind: "env" }
  | { kind: "dashboard"; sessionVersion: number; passwordHash: string }
  | { kind: "recovery"; epoch: string };

export function dashboardProof(c: OwnerCredentials): OwnerProof {
  return { kind: "dashboard", sessionVersion: c.sessionVersion, passwordHash: c.passwordHash };
}

function recoveryEpoch(state: OwnerState): string {
  if (state.invalid.credentials) return "invalid";
  return state.credentials ? String(state.credentials.sessionVersion) : "none";
}

// users.ts (and with it the storage backend) is imported lazily so that
// src/proxy.ts, which imports this file, only bundles the cheap token check.

const IS_PRODUCTION = process.env.NODE_ENV === "production";

/**
 * The "__Host-" prefix makes browsers require Secure, Path=/ and no Domain, so
 * it only works over https. In production we always use it. In development
 * (plain http://localhost) a Secure cookie would be dropped, so we fall back to
 * an unprefixed, non-Secure cookie there only. Note: `next start` locally over
 * http also runs with NODE_ENV=production and will not keep the session; test
 * production builds over https (for example a Vercel preview).
 */
export const SESSION_COOKIE = IS_PRODUCTION
  ? "__Host-birbaux_admin"
  : "birbaux_admin";

const SESSION_SECONDS = 60 * 60 * 24;
const MIN_SECRET_LENGTH = 32;
/** Bump to log out every existing session without changing any secret. */
const SESSION_VERSION = "2";
const LOGIN_MAX = 254;
const SECRET_INPUT_MAX = 1000;

const USER_ID_RE =
  /^(?:builtin-owner|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/;

function sha256(value: string): Buffer {
  return createHash("sha256").update(value).digest();
}

/** The signing secret, or null when missing or too short (fail closed). */
function sessionSecret(): string | null {
  const secret = process.env.ADMIN_SESSION_SECRET;
  return secret && secret.length >= MIN_SECRET_LENGTH ? secret : null;
}

function hmac(secret: string, data: string): string {
  return createHmac("sha256", secret).update(data).digest("hex");
}

function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a, "utf8");
  const y = Buffer.from(b, "utf8");
  return x.length === y.length && timingSafeEqual(x, y);
}

// ---------------------------------------------------------------------------
// Fingerprints. Stored in the token so the proxy can check the signature
// without reading storage; pages and actions recompute and compare. They are
// keyed HMAC outputs, so the token never exposes a bare hash of a secret.
// ---------------------------------------------------------------------------

/** Fingerprint for sessions proven with ADMIN_PASSWORD (default, and recovery). */
function envBuiltinFingerprint(): string | null {
  const secret = sessionSecret();
  const password = process.env.ADMIN_PASSWORD;
  if (!secret || !password) return null;
  return hmac(secret, `fp|builtin|${sha256(password).toString("hex")}`);
}

function recoveryFingerprint(epoch: string): string | null {
  const secret = sessionSecret();
  const password = process.env.ADMIN_PASSWORD;
  if (!secret || !password) return null;
  return hmac(secret, `fp|builtin-recovery|${epoch}|${sha256(password).toString("hex")}`);
}

function proofFingerprint(proof: OwnerProof): string | null {
  const secret = sessionSecret();
  if (!secret) return null;
  switch (proof.kind) {
    case "env":
      return envBuiltinFingerprint();
    case "dashboard":
      return hmac(
        secret,
        `fp|builtin-profile|${proof.sessionVersion}|${sha256(proof.passwordHash).toString("hex")}`,
      );
    case "recovery":
      return recoveryFingerprint(proof.epoch);
    default:
      return null;
  }
}

function storedFingerprint(
  id: string,
  sessionVersion: number,
  passwordHash: string,
): string | null {
  const secret = sessionSecret();
  if (!secret) return null;
  return hmac(
    secret,
    `fp|user|${id}|${sessionVersion}|${sha256(passwordHash).toString("hex")}`,
  );
}

function signToken(userId: string, expiry: string, fp: string): string | null {
  const secret = sessionSecret();
  if (!secret) return null;
  return hmac(secret, `sig|${SESSION_VERSION}.${userId}.${expiry}.${fp}`);
}

type ParsedToken = { userId: string; expiry: number; fp: string };

/**
 * Cheap check used by the proxy: format, HMAC signature and expiry. Does not
 * read storage and does not prove the user still exists or kept the password.
 * Token format: "<version>.<userId>.<expiryMs>.<fp hex>.<mac hex>".
 */
export function parseSessionToken(token: string | undefined): ParsedToken | null {
  if (!token || token.length > 512) return null;
  const parts = token.split(".");
  if (parts.length !== 5) return null;
  const [version, userId, expiry, fp, mac] = parts;
  if (
    version !== SESSION_VERSION ||
    !USER_ID_RE.test(userId) ||
    !/^\d{1,16}$/.test(expiry) ||
    !/^[0-9a-f]{64}$/.test(fp) ||
    !/^[0-9a-f]{64}$/.test(mac)
  ) {
    return null;
  }
  const expected = signToken(userId, expiry, fp);
  if (!expected || !safeEqual(mac, expected)) return null;
  if (!(Number(expiry) > Date.now())) return null;
  return { userId, expiry: Number(expiry), fp };
}

export function verifySessionToken(token: string | undefined): boolean {
  return parseSessionToken(token) !== null;
}

// ---------------------------------------------------------------------------
// Login
// ---------------------------------------------------------------------------

export const LOGIN_FAILURE_MESSAGE = "Incorrect login or password.";

/**
 * Verify a login identifier and password. Returns the user or null; the caller
 * must not reveal which part was wrong. Unknown users still cost one scrypt.
 */
export async function authenticate(
  login: string,
  password: string,
): Promise<{ user: SessionUser; proof?: OwnerProof } | null> {
  if (
    typeof login !== "string" ||
    typeof password !== "string" ||
    login.length > LOGIN_MAX ||
    password.length > SECRET_INPUT_MAX ||
    !sessionSecret()
  ) {
    return null;
  }
  const identifier = login.trim().toLowerCase();
  const users = await import("@/lib/users");

  // Owner first: the built-in owner and stored users never share an email
  // (uniqueness is enforced across both), but check the owner before storage.
  const state = await readOwnerState();
  if (
    identifier === BUILTIN_OWNER_LOGIN ||
    (identifier && state.profile?.email && identifier === state.profile.email)
  ) {
    // Same storage and scrypt work as the other branches, result discarded.
    if (identifier) await users.findStoredUserForAuth(identifier);
    const result = await users.verifyOwnerPassword(password, state);
    if (!result.ok) return null;
    const proof: OwnerProof = result.recovery
      ? { kind: "recovery", epoch: recoveryEpoch(state) }
      : state.credentials
        ? dashboardProof(state.credentials)
        : { kind: "env" };
    return { user: ownerSessionUser(state.profile), proof };
  }

  const found = identifier ? await users.findStoredUserForAuth(identifier) : null;
  if (!found) {
    await users.verifyDummyPassword(password);
    return null;
  }
  if (!(await users.verifyPasswordHash(password, found.passwordHash))) return null;
  return { user: toSessionUser(found.user) };
}

function ownerSessionUser(profile: OwnerProfile | null): SessionUser {
  return {
    id: BUILTIN_OWNER_ID,
    name: profile?.name ?? OWNER_DEFAULT_NAME,
    email: profile?.email ?? BUILTIN_OWNER_LOGIN,
    role: "owner",
    builtin: true,
  };
}

function toSessionUser(u: {
  id: string;
  name: string;
  email: string;
  role: SessionUser["role"];
}): SessionUser {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    builtin: u.id === BUILTIN_OWNER_ID,
  };
}

// ---------------------------------------------------------------------------
// Session cookie
// ---------------------------------------------------------------------------

/** Issue the session cookie for an authenticated user. Throws when not configured. */
export async function createSession(user: SessionUser, proof?: OwnerProof): Promise<void> {
  let fp: string | null = null;
  if (user.builtin) {
    // No default proof: a built-in session without one is refused (throws).
    fp = proof ? proofFingerprint(proof) : null;
  } else {
    const { getStoredUserForAuth } = await import("@/lib/users");
    const stored = await getStoredUserForAuth(user.id);
    if (stored) {
      fp = storedFingerprint(user.id, stored.sessionVersion, stored.passwordHash);
    }
  }
  const expiry = String(Date.now() + SESSION_SECONDS * 1000);
  const mac = fp ? signToken(user.id, expiry, fp) : null;
  if (!fp || !mac) throw new Error("Admin session is not configured");
  (await cookies()).set(
    SESSION_COOKIE,
    `${SESSION_VERSION}.${user.id}.${expiry}.${fp}.${mac}`,
    {
      httpOnly: true,
      secure: IS_PRODUCTION,
      sameSite: "strict",
      path: "/",
      maxAge: SESSION_SECONDS,
    },
  );
}

export async function destroySession(): Promise<void> {
  // Expire with the same attributes: a __Host- cookie must carry Secure.
  (await cookies()).set(SESSION_COOKIE, "", {
    httpOnly: true,
    secure: IS_PRODUCTION,
    sameSite: "strict",
    path: "/",
    maxAge: 0,
  });
}

/**
 * Full session check: signature and expiry, then for stored users that the user
 * still exists and the fingerprint (sessionVersion + password hash) matches.
 * The role is always taken from storage, never from the cookie. Cached per request.
 */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  // Session checks read the clock; mark this as request-time work under cacheComponents.
  await connection();
  const parsed = parseSessionToken((await cookies()).get(SESSION_COOKIE)?.value);
  if (!parsed) return null;

  if (parsed.userId === BUILTIN_OWNER_ID) {
    try {
      const state = await readOwnerState();
      const recoveryOn = process.env.ADMIN_RECOVERY === "1";
      const matches = (fp: string | null) => !!fp && safeEqual(parsed.fp, fp);
      const recoveryOk = () => recoveryOn && matches(recoveryFingerprint(recoveryEpoch(state)));
      let valid: boolean;
      if (state.invalid.profile || state.invalid.credentials) {
        // Fail closed on damaged owner data: only a recovery session works.
        valid = recoveryOk();
      } else if (state.credentials) {
        valid = matches(proofFingerprint(dashboardProof(state.credentials))) || recoveryOk();
      } else {
        valid = matches(envBuiltinFingerprint());
      }
      return valid ? ownerSessionUser(state.profile) : null;
    } catch {
      // Storage unavailable: fail closed.
      return null;
    }
  }

  try {
    const { getStoredUserForAuth } = await import("@/lib/users");
    const stored = await getStoredUserForAuth(parsed.userId);
    if (!stored) return null;
    const fp = storedFingerprint(
      stored.user.id,
      stored.sessionVersion,
      stored.passwordHash,
    );
    if (!fp || !safeEqual(parsed.fp, fp)) return null;
    return toSessionUser(stored.user);
  } catch {
    // Storage unavailable: fail closed.
    return null;
  }
});

export async function isAdmin(): Promise<boolean> {
  return (await getSessionUser()) !== null;
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/admin/login");
  return user;
}

export async function requireOwner(): Promise<SessionUser> {
  const user = await requireAdmin();
  if (user.role !== "owner") redirect("/admin");
  return user;
}
