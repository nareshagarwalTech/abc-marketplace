import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getEnv } from "@/lib/env";
import { staffById, type Staff } from "@/lib/staff";

/**
 * Minimal staff session for the demo: a passcode exchanged for a signed, http-only cookie naming the staff member.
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

/** Cookie value: `<expiresMs>.<staffId>.<signature over both>`. */
export async function currentStaff(): Promise<Staff | null> {
  const value = (await cookies()).get(COOKIE)?.value;
  if (!value) return null;
  const [expires, staffId, signature] = value.split(".");
  if (!expires || !staffId || !signature || !safeEqual(signature, sign(`${expires}.${staffId}`))) return null;
  if (Number(expires) <= Date.now()) return null;
  return staffById(staffId) ?? null;
}

export async function isAdmin(): Promise<boolean> {
  return (await currentStaff()) !== null;
}

/** Call at the top of every staff page and staff Server Action. */
export async function requireAdmin(): Promise<void> {
  if (!(await isAdmin())) redirect("/admin/login");
}

/** Same check, returning who is signed in (for "who did it" records and the portal header). */
export async function requireStaff(): Promise<Staff> {
  const staff = await currentStaff();
  if (!staff) redirect("/admin/login");
  return staff;
}

export async function startAdminSession(passcode: string, staffId: string): Promise<boolean> {
  if (!safeEqual(passcode, getEnv().ADMIN_PASSCODE)) return false;
  const staff = staffById(staffId);
  if (!staff) return false;
  const expires = String(Date.now() + SESSION_MS);
  (await cookies()).set(COOKIE, `${expires}.${staff.id}.${sign(`${expires}.${staff.id}`)}`, {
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
