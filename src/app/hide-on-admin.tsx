"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** Staff pages keep their own header area, so public-only header items are not rendered under /admin. */
export function HideOnAdmin({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (pathname === "/admin" || pathname.startsWith("/admin/")) return null;
  return <>{children}</>;
}
