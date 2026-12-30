import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import Link from "next/link";
import { Suspense } from "react";
import { Logo } from "@/components/brand/logo";
import { FeedbackWidget } from "./feedback-widget";
import { HideOnAdmin } from "./hide-on-admin";
import { PromoBanner } from "./promo-banner";
import { NavItems, SiteNavLinks } from "./site-nav";
import "./globals.css";

// Self-hosted at build time by next/font: no request to Google at runtime.
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-body", display: "swap" });

export const metadata: Metadata = {
  title: { default: "ABC Co — Sell your phone for cash", template: "%s · ABC Co" },
  description:
    "Get an instant price for your used phone, locked for 14 days. Ship it free or drop it at a partner store, and get paid within 2 business days.",
};

const FOOTER: Array<{ title: string; links: Array<{ href: string; label: string }> }> = [
  {
    title: "Sell",
    links: [
      { href: "/quote", label: "Get a price" },
      { href: "/track", label: "Track a trade-in" },
      { href: "/#how-it-works", label: "How it works" },
      { href: "/#conditions", label: "Condition guide" },
    ],
  },
  {
    title: "Business",
    links: [
      { href: "/listings", label: "Wholesale lots" },
      { href: "/admin", label: "Staff portal" },
    ],
  },
  {
    title: "Help",
    links: [
      { href: "/#faq", label: "Questions and answers" },
      { href: "/#payouts", label: "How you get paid" },
    ],
  },
];

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`h-full antialiased ${jakarta.variable}`}
      style={{ ["--font-heading" as string]: "var(--font-body)" }}
    >
      <body className="flex min-h-full flex-col overflow-x-clip">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 print:hidden">
          Skip to content
        </a>
        {/* Customers only; shown by date in the browser so no date is baked in at build time. */}
        <Suspense fallback={null}>
          <div className="print:hidden">
            <HideOnAdmin>
              <PromoBanner />
            </HideOnAdmin>
          </div>
        </Suspense>
        <header className="sticky top-0 z-30 print:hidden border-b border-line bg-surface/90 backdrop-blur">
          <nav
            aria-label="Main"
            className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
          >
            <Link
              href="/"
              className="rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
            >
              <Logo />
            </Link>
            {/* On phones the links sit on one row that scrolls sideways instead of wrapping word by word. */}
            <ul className="no-scrollbar -mx-1 flex items-center gap-1 overflow-x-auto text-sm whitespace-nowrap">
              <Suspense fallback={<NavItems pathname="" />}>
                <SiteNavLinks />
              </Suspense>
            </ul>
          </nav>
        </header>
        <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
          {children}
        </main>
        <footer className="mt-12 print:hidden bg-brand-deep text-white">
          <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
            <div className="space-y-3">
              <Logo tagline inverse />
              <p className="max-w-xs text-sm text-white/75">
                We buy used phones at a fair, instant price and give them a second life, or recycle them responsibly.
              </p>
            </div>
            {FOOTER.map((col) => (
              <div key={col.title} className="space-y-2">
                <h2 className="text-sm font-semibold text-white">{col.title}</h2>
                <ul className="space-y-1.5 text-sm">
                  {col.links.map((l) => (
                    <li key={l.href}>
                      <Link href={l.href} className="text-white/75 hover:text-white hover:underline">
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="border-t border-white/10">
            <p className="mx-auto max-w-6xl px-4 py-4 text-xs text-white/60">
              ABC Co is a fictional company for a product demo. All data is synthetic.
            </p>
          </div>
        </footer>
        {/* Customers only. Suspense: usePathname() in HideOnAdmin is a request-time value. */}
        <Suspense fallback={null}>
          <div className="print:hidden">
            <HideOnAdmin>
              <FeedbackWidget />
            </HideOnAdmin>
          </div>
        </Suspense>
      </body>
    </html>
  );
}
