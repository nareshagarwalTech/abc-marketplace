---
id: features.quote-page
title: "Feature: instant trade-in quote"
audience: internal
module: quotes
owner: pricing-team
status: current
updated: 2026-12-01
related: [domain.trade-in-quotes, domain.grading]
---

# Feature: instant trade-in quote

**What it does.** A customer picks a device and a condition and gets a price instantly, with a shareable quote page.

| Item           | Location                                                                              |
| -------------- | ------------------------------------------------------------------------------------- |
| Form page      | `src/app/quote/page.tsx`, client form `src/app/quote/quote-form.tsx`                  |
| Server Action  | `src/app/quote/actions.ts` (`createQuoteAction`)                                      |
| Business logic | `src/server/quotes.ts` (`createQuote`, `getQuoteWithDevice`), `src/domain/pricing.ts` |
| Quote page     | `src/app/quote/[id]/page.tsx` (shows price, expiry, reference)                        |
| Data           | `quotes` table (`src/db/schema.ts`)                                                   |
| Unit tests     | `src/domain/pricing.test.ts`, `src/server/server.test.ts`                             |
| E2E tests      | `e2e/quote.spec.ts`                                                                   |

**Behaviour**

- Validation messages: "Choose a device", "Choose a condition".
- Recycle-only quotes show "Free recycling" instead of a price.
- Unknown or malformed quote ids show the not-found page.
- Test ids: `quote-card`, `quote-price`, `quote-expiry`.
