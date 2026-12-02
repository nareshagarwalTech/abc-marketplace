import type { Metadata } from "next";
import { Recycle } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { HelpLink } from "./help-link";
import { HideOnAdmin } from "./hide-on-admin";
import { NavItems, SiteNavLinks } from "./site-nav";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "ABC Co — Trade in your phone", template: "%s · ABC Co" },
  description: "Get an instant quote for your used phone, or buy graded devices wholesale.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4">
          Skip to content
        </a>
        <header className="border-b border-line bg-surface">
          <nav
            aria-label="Main"
            className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
          >
            <Link href="/" className="inline-flex items-center gap-2 text-lg font-semibold tracking-tight text-brand">
              <span className="inline-flex size-8 items-center justify-center rounded-lg bg-brand text-brand-contrast">
                <Recycle size={18} aria-hidden="true" />
              </span>
              ABC Co
            </Link>
            {/* On phones the links sit on one row that scrolls sideways instead of wrapping word by word. */}
            <ul className="no-scrollbar -mx-1 flex gap-1 overflow-x-auto text-sm whitespace-nowrap">
              <Suspense fallback={<NavItems pathname="" />}>
                <SiteNavLinks />
              </Suspense>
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
        <footer className="border-t border-line bg-surface py-4 text-center text-xs text-muted">
          <span className="inline-flex items-center gap-1.5">
            <Recycle size={13} aria-hidden="true" />
            ABC Co is a fictional company. All data is synthetic.
          </span>
        </footer>
      </body>
    </html>
  );
}
