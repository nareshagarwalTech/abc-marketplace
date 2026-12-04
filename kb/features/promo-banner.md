---
id: features.promo-banner
title: "Feature: Black Friday banner"
audience: internal
module: platform
owner: product-team
status: current
updated: 2026-12-04
related: [features.home-page, features.feedback-button, features.admin-pricing]
---

# Feature: Black Friday banner

**What it does.** During the Black Friday offer dates every public page shows a dark green banner at the very top:
"Black Friday: get a 5% bonus on your trade-in quote with code ABCFRIDAY". It only announces the offer; the bonus
calculation and the code itself are a separate piece of work. Customers can dismiss the banner with a **Dismiss**
button.

| Item         | Location                                                                       |
| ------------ | ------------------------------------------------------------------------------ |
| Date rule    | `src/domain/promo-banner.ts` (`isPromoBannerActive`, `PROMO_BANNER_MESSAGE`)   |
| Banner       | `src/app/promo-banner.tsx` (client component, mounted in `src/app/layout.tsx`) |
| Admin hiding | `src/app/hide-on-admin.tsx` wraps the banner, same as the feedback button      |
| Unit tests   | `src/domain/promo-banner.test.ts`                                              |
| E2E tests    | `e2e/promo-banner.spec.ts` (fakes the browser clock with `page.clock`)         |

**Behaviour**

- **Dates.** From Nov 28 00:00 up to, but not including, Dec 1 00:00 US Central (America/Chicago), **every year**
  (confirmed by the tech lead: recurring, not a single year). Start is shown, end is hidden. In 2027 that is
  2027-11-28T06:00Z to 2027-12-01T06:00Z. The check uses the US Central calendar date, so it is the same for every
  viewer whatever their own timezone. The dates are fixed in code, not editable in admin.
- **Time source.** The browser's clock decides, after the page loads; the server HTML never contains the banner, so
  no date is baked in at build time.
- **Dismissal.** Stored in `sessionStorage`: the banner stays hidden on other public pages until the browser session
  ends, then shows again. After dismissing, focus moves to the logo link in the header.
- **Admin.** Never shown on `/admin` pages (including `/admin/login`).
- **Accessibility.** The message is real text. The button is a `<button>` named "Dismiss Black Friday banner" with a
  visible focus outline.

## Not yet built

- Editing the offer dates in admin.
- Remembering dismissal beyond the browser session.
