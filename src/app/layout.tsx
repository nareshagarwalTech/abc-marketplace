import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { HelpLink } from "./help-link";
import { HideOnAdmin } from "./hide-on-admin";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "ABC Co — Trade in your phone", template: "%s · ABC Co" },
  description: "Get an instant quote for your used phone, or buy graded devices wholesale.",
};

const NAV = [
  { href: "/quote", label: "Get a quote" },
  { href: "/track", label: "Track my trade-in" },
  { href: "/listings", label: "Wholesale" },
  { href: "/admin", label: "Staff portal" },
] as const;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4">
          Skip to content
        </a>
        <header className="border-b border-line bg-surface">
          <nav aria-label="Main" className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
            <Link href="/" className="text-lg font-semibold tracking-tight text-brand">
              ABC Co
            </Link>
            <ul className="flex gap-4 text-sm">
              {NAV.map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className="hover:underline">
                    {item.label}
                  </Link>
                </li>
              ))}
              {/* Suspense: usePathname() in HideOnAdmin and connection() in HelpLink are request-time values. */}
              <Suspense fallback={null}>
                <HideOnAdmin>
                  <HelpLink />
                </HideOnAdmin>
              </Suspense>
            </ul>
          </nav>
        </header>
        <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
          {children}
        </main>
        <footer className="border-t border-line py-4 text-center text-xs text-muted">
          ABC Co is a fictional company. All data is synthetic.
        </footer>
      </body>
    </html>
  );
}
