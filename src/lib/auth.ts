import "server-only";

import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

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
const SESSION_VERSION = "1";

function sha256(value: string): Buffer {
  return createHash("sha256").update(value).digest();
}

/** The signing secret, or null when missing or too short (fail closed). */
function sessionSecret(): string | null {
  const secret = process.env.ADMIN_SESSION_SECRET;
  return secret && secret.length >= MIN_SECRET_LENGTH ? secret : null;
}

/**
 * HMAC over version, expiry and a fingerprint of ADMIN_PASSWORD, so changing
 * the password (or SESSION_VERSION) invalidates every issued token.
 * Returns null when the session is not configured.
 */
function sign(expiry: string): string | null {
  const secret = sessionSecret();
  const password = process.env.ADMIN_PASSWORD;
  if (!secret || !password) return null;
  const fingerprint = sha256(password).toString("hex");
  return createHmac("sha256", secret)
    .update(`${SESSION_VERSION}.${expiry}.${fingerprint}`)
    .digest("hex");
}

/** Constant-time password check. Fails closed when not configured. */
export function verifyPassword(input: string): boolean {
  const expected = process.env.ADMIN_PASSWORD;
  if (!expected || !sessionSecret()) return false;
  return timingSafeEqual(sha256(input), sha256(expected));
}

/** Token format: "<expiryMs>.<hex hmac>". */
export function verifySessionToken(token: string | undefined): boolean {
  if (!token) return false;
  const [expiry, mac, ...rest] = token.split(".");
  if (!expiry || !mac || rest.length > 0 || !/^\d{1,16}$/.test(expiry)) {
    return false;
  }
  const expectedMac = sign(expiry);
  if (!expectedMac) return false;
  const given = Buffer.from(mac, "utf8");
  const expected = Buffer.from(expectedMac, "utf8");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return false;
  }
  return Number(expiry) > Date.now();
}

export async function createSession(): Promise<void> {
  const expiry = String(Date.now() + SESSION_SECONDS * 1000);
  const mac = sign(expiry);
  if (!mac) throw new Error("Admin session is not configured");
  (await cookies()).set(SESSION_COOKIE, `${expiry}.${mac}`, {
    httpOnly: true,
    secure: IS_PRODUCTION,
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_SECONDS,
  });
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

export async function isAdmin(): Promise<boolean> {
  return verifySessionToken((await cookies()).get(SESSION_COOKIE)?.value);
}

export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) redirect("/admin/login");
}
