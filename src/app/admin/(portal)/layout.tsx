import { connection } from "next/server";
import { Suspense } from "react";
import { requireStaff } from "@/lib/auth";
import { getEnv } from "@/lib/env";
import { DEPARTMENTS } from "@/lib/staff";
import { logoutAction } from "../actions";
import { PortalNav } from "./portal-nav";
import { RequestChangeLink } from "./request-change";

/** Staff portal frame: who is signed in, the department screens, sign out. Every page also calls requireAdmin(). */
export default function PortalLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div className="space-y-6">
      <Suspense fallback={<div className="h-16" />}>
        <StaffBar />
      </Suspense>
      {children}
    </div>
  );
}

async function StaffBar() {
  await connection();
  const staff = await requireStaff();
  return (
    <div className="space-y-3 border-b border-line pb-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm">
          <span className="font-semibold">Staff portal</span>{" "}
          <span className="text-muted">
            · {staff.name}, {DEPARTMENTS[staff.department]}
          </span>
        </p>
        <div className="flex items-center gap-2">
          <RequestChangeLink consoleUrl={getEnv().CONSOLE_URL} staffId={staff.id} />
          <form action={logoutAction}>
            <button type="submit" className="btn-secondary">
              Sign out
            </button>
          </form>
        </div>
      </div>
      <PortalNav />
    </div>
  );
}
