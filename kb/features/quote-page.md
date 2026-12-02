---
id: features.quote-page
title: "Feature: instant trade-in quote"
audience: internal
module: quotes
owner: pricing-team
status: current
updated: 2026-12-02
related: [domain.trade-in-quotes, domain.grading]
---

# Feature: instant trade-in quote

**What it does.** A customer picks a device and a condition and gets a price instantly, with a shareable quote page.
On that page they can **accept** the price (email + payout method), which starts the trade-in lifecycle
(`domain.trade-in-quotes`), and later **track** it at `/track`.

| Item           | Location                                                                                                                   |
| -------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Form page      | `src/app/quote/page.tsx`, client form `src/app/quote/quote-form.tsx` (also the home hero)                                  |
| Server Action  | `src/app/quote/actions.ts` (`createQuoteAction`)                                                                           |
| Business logic | `src/server/quotes.ts` (`createQuote`, `getQuoteWithDevice`), `src/domain/pricing.ts`                                      |
| Quote page     | `src/app/quote/[id]/page.tsx` (shows price, expiry, reference; accept form `accept-form.tsx`)                              |
| Accept / track | `src/app/quote/actions.ts` (`acceptQuoteAction`, `trackAction`), `src/server/trade-ins.ts` (`acceptQuote`, `trackTradeIn`) |
| Tracking page  | `src/app/track/page.tsx`, `track-form.tsx` (POST, so the email never appears in a URL)                                     |
| Data           | `quotes` table (`src/db/schema.ts`)                                                                                        |
| Unit tests     | `src/domain/pricing.test.ts`, `src/server/server.test.ts`                                                                  |
| E2E tests      | `e2e/quote.spec.ts`, `e2e/journeys.spec.ts`                                                                                |

**Behaviour**

- **Live price.** As the customer picks a phone and a condition, "Your price" updates on the page before they submit.
  It uses the same rule as the server (`calculateQuotePriceCents`), so it always matches the quote. With only a phone
  chosen it shows "Up to $X" (`bestOfferCents`). Each condition card also shows its price for the chosen phone.
- **Brand filter.** Brand buttons above the Device list narrow it to one brand ("All brands" shows every phone).
- **Preselected phone.** `/quote?device=<id>` preselects that phone (used by the home page's popular phones).
- Condition cards show the grade definition from `GRADE_DEFINITIONS` (`src/domain/pricing.ts`, same text as
  `domain.grading`).
- The quote page shows a countdown bar to expiry, "What happens next" (send it free, we inspect it, get paid), and
  payout choices as cards.

- Validation messages: "Choose a device", "Choose a condition".
- Recycle-only quotes show "Free recycling" instead of a price.
- Unknown or malformed quote ids show the not-found page.
- Accepting needs a valid, unexpired, non-recycle quote that isn't already accepted.
- Tracking needs both the quote reference and the email used to accept; either alone reveals nothing.
- Test ids: `quote-card`, `quote-price`, `quote-expiry`, `accepted-card`, `tracking`.

## Not yet built

- Emailing the quote or tracking link to the customer.
- Text (SMS) updates when the status changes.
- The customer approving or rejecting a regraded price online (today Support calls them).
