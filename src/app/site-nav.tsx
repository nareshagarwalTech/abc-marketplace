"use client";

import { Boxes, Building2, Calculator, PackageSearch, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV: ReadonlyArray<{ href: string; label: string; icon: LucideIcon }> = [
  { href: "/quote", label: "Get a quote", icon: Calculator },
  { href: "/track", label: "Track my trade-in", icon: PackageSearch },
  { href: "/listings", label: "Wholesale", icon: Boxes },
  { href: "/admin", label: "Staff portal", icon: Building2 },
];

/** The links with the current section marked (aria-current). Pure: the fallback below uses it too. */
export function NavItems({ pathname }: { pathname: string }) {
  return (
    <>
      {NAV.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <li key={href}>
            <Link
              href={href}
              aria-current={active ? "page" : undefined}
              className={
                href === "/quote" ? "sui-btn sui-btn-primary sui-btn-sm" : `nav-link ${active ? "nav-link-active" : ""}`
              }
            >
              <Icon size={15} aria-hidden="true" />
              {label}
            </Link>
          </li>
        );
      })}
    </>
  );
}

/**
 * Header links with icons; the current section is highlighted. usePathname() is request-time data, so the layout
 * wraps this in <Suspense> with <NavItems pathname="" /> as the fallback (same links, nothing highlighted).
 */
export function SiteNavLinks() {
  return <NavItems pathname={usePathname()} />;
}
