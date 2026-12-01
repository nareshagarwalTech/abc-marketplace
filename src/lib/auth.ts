import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getEnv } from "@/lib/env";

/**
 * Minimal admin session for the demo: a passcode exchanged for a signed, http-only cookie.
 * Production design replaces this with SSO (see kb/architecture/overview.md).
 * Agent rule: this file is a protected path and must not be changed by the build agent.
 */
const COOKIE = "abc_admin";
const SESSION_MS = 8 * 60 * 60 * 1000;

function sign(value: string): string {
  return createHmac("sha256", getEnv().SESSION_SECRET).update(value).digest("base64url");
}

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

export async function isAdmin(): Promise<boolean> {
  const value = (await cookies()).get(COOKIE)?.value;
  if (!value) return false;
  const [expires, signature] = value.split(".");
  if (!expires || !signature || !safeEqual(signature, sign(expires))) return false;
  return Number(expires) > Date.now();
}

/** Call at the top of every admin page and admin Server Action. */
export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) redirect("/admin/login");
}

export async function startAdminSession(passcode: string): Promise<boolean> {
  if (!safeEqual(passcode, getEnv().ADMIN_PASSCODE)) return false;
  const expires = String(Date.now() + SESSION_MS);
  (await cookies()).set(COOKIE, `${expires}.${sign(expires)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production" && process.env.ABC_INSECURE_COOKIES !== "1",
    path: "/",
    maxAge: SESSION_MS / 1000,
  });
  return true;
}

export async function endAdminSession(): Promise<void> {
  (await cookies()).delete(COOKIE);
}
