"use client";

import { Boxes, ClipboardList, LayoutDashboard, Sparkles, Tags, Truck, type LucideIcon } from "lucide-react";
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

const ICONS: Record<(typeof PORTAL_SCREENS)[number]["href"], LucideIcon> = {
  "/admin": LayoutDashboard,
  "/admin/pricing": Tags,
  "/admin/quotes": ClipboardList,
  "/admin/trade-ins": Truck,
  "/admin/lots": Boxes,
  "/admin/whats-new": Sparkles,
};

export function PortalNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Staff portal">
      <ul className="flex flex-wrap gap-1 text-sm">
        {PORTAL_SCREENS.map((s) => {
          const active = s.href === "/admin" ? pathname === "/admin" : pathname.startsWith(s.href);
          const Icon = ICONS[s.href];
          return (
            <li key={s.href}>
              <Link
                href={s.href}
                aria-current={active ? "page" : undefined}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 transition-colors ${
                  active
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:bg-card hover:text-foreground"
                }`}
              >
                <Icon size={15} aria-hidden="true" />
                {s.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
