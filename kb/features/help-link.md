---
id: features.help-link
title: "Feature: Help link in the site header"
audience: internal
module: platform
owner: platform-team
status: current
updated: 2026-12-01
related: [standards.security, features.quote-page, domain.trade-in-quotes, domain.payouts, features.admin-pricing]
---

# Feature: Help link in the site header

**What it does.** Public pages show a "Help" link in the header that opens the customer help chat in a new tab, so
customers can ask about quotes and payouts without emailing support. The chat itself is hosted elsewhere and is not
part of this app.

| Item         | Location                                                                             |
| ------------ | ------------------------------------------------------------------------------------ |
| Link         | `src/app/help-link.tsx` (`HelpLink`, rendered in the header of `src/app/layout.tsx`) |
| Admin hiding | `src/app/hide-on-admin.tsx` (`HideOnAdmin`)                                          |
| Config       | `HELP_CHAT_URL` in `src/lib/env.ts`, read with `getEnv()`                            |
| Unit tests   | `src/lib/env.test.ts`                                                                |
| E2E tests    | `e2e/help-link.spec.ts` (needs the second server in `playwright.config.ts`)          |

**Configuration: `HELP_CHAT_URL`**

- Optional. The help chat URL differs per environment, so each deployment sets its own value.
- Must be a valid `http` or `https` URL. Anything else (for example plain text or a `javascript:` URL) fails
  validation in `getEnv()` with the usual "Invalid environment: HELP_CHAT_URL: ..." error, so an invalid value is
  never rendered as a link. Because `getEnv()` is shared, a bad value fails the whole app at startup/first request,
  not just the header, so check the value when you set it.
- Unset or empty means the Help link is hidden and pages render normally.
- Read per request (the link calls `connection()` inside a `<Suspense>`), so the value is not baked in at build time.

**Behaviour**

- The link sits in the main navigation after "Wholesale" and "Admin", so it is last in keyboard order.
- It opens in a new tab: `target="_blank"` and `rel="noopener noreferrer"`, so the current page stays open.
- Accessible name is "Help (opens in a new tab)"; the extra words are screen-reader-only text. It has a visible
  focus outline.
- Not shown on any `/admin` page (including `/admin/login` and `/admin/pricing`).

**Setup notes for the team.** Set `HELP_CHAT_URL` in each environment (Vercel project settings). The local default is
unset, so no Help link shows in development unless you add it to your own environment.
