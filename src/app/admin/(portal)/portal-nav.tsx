"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** One screen per department. Each is a backlog owner in the demo. */
export const PORTAL_SCREENS = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/pricing", label: "Pricing" },
  { href: "/admin/quotes", label: "Quotes" },
  { href: "/admin/trade-ins", label: "Trade-ins" },
  { href: "/admin/lots", label: "Wholesale lots" },
  { href: "/admin/whats-new", label: "What's new" },
] as const;

export function PortalNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Staff portal">
      <ul className="flex flex-wrap gap-1 text-sm">
        {PORTAL_SCREENS.map((s) => {
          const active = s.href === "/admin" ? pathname === "/admin" : pathname.startsWith(s.href);
          return (
            <li key={s.href}>
              <Link
                href={s.href}
                aria-current={active ? "page" : undefined}
                className={`rounded-md px-3 py-1.5 ${active ? "bg-brand text-brand-contrast" : "hover:bg-surface"}`}
              >
                {s.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
