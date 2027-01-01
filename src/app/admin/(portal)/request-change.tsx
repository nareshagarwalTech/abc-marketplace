"use client";

import { usePathname } from "next/navigation";
import { PORTAL_SCREENS } from "./portal-nav";

/**
 * "Request a change" opens the Citizen Development console as the same person, with the current screen as context,
 * so a business user asks for a change from where they work.
 */
export function RequestChangeLink({ consoleUrl, staffId }: { consoleUrl: string; staffId: string }) {
  const pathname = usePathname();
  const screen = PORTAL_SCREENS.find((s) =>
    s.href === "/admin" ? pathname === "/admin" : pathname.startsWith(s.href),
  );
  const url = new URL("/intake", consoleUrl);
  url.searchParams.set("as", staffId);
  url.searchParams.set("screen", screen?.href ?? "/admin");
  url.searchParams.set("label", screen?.label ?? "Staff portal");
  return (
    <a href={url.toString()} className="sui-btn sui-btn-primary" data-testid="request-change">
      Request a change
    </a>
  );
}
