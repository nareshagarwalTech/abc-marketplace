---
id: features.quote-page
title: "Feature: instant trade-in quote"
audience: internal
module: quotes
owner: pricing-team
status: current
updated: 2026-12-04
related: [domain.trade-in-quotes, domain.grading, features.admin-pricing, support.faq-trade-in]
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
| E2E tests      | `e2e/quote.spec.ts`, `e2e/journeys.spec.ts`, `e2e/copy-reference.spec.ts`, `e2e/print-invoice.spec.ts`                     |

**Behaviour**

- **Live price.** As the customer picks a phone and a condition, "Your price" updates on the page before they submit.
  It uses the same rule as the server (`calculateQuotePriceCents`, plus `applyPromoBonus` when a code is entered), so it always matches the quote. With only a phone
  chosen it shows "Up to $X" (`bestOfferCents`). Each condition card also shows its price for the chosen phone.
- **Brand filter.** Brand buttons above the Device list narrow it to one brand ("All brands" shows every phone).
- **Preselected phone.** `/quote?device=<id>` preselects that phone (used by the home page's popular phones).
- Condition cards show the grade definition from `GRADE_DEFINITIONS` (`src/domain/pricing.ts`, same text as
  `domain.grading`).
- The quote page shows a countdown bar to expiry, "What happens next" (send it free, we inspect it, get paid), and
  payout choices as cards.

- **Promo code.** An optional, labelled "Promo code (optional)" field below the condition step (also in the home hero,
  since it is the same `QuoteForm`). Typing **ABCFRIDAY** (case and surrounding spaces ignored) adds 5% to "Your
  price" live, with a line "Includes ABCFRIDAY bonus: +$11.60" (iPhone 14 128GB grade B: $232.00 becomes $243.60). The
  form uses `applyPromoBonus` from `src/domain/pricing.ts`, the same function `createQuote` and the regrade use, so
  the live price equals the quote. The rule is in `domain.trade-in-quotes` ("Promo bonus").
  - Empty code: normal price, nothing recorded. Unknown code: no quote is created and the error "That promo code
    isn't recognised." (`role="alert"`) shows next to the field with the typed value kept; the field has
    `aria-invalid` and `aria-describedby` pointing at the error (and at the bonus line when there is one).
  - Recycle-only results get no bonus and record no code.
  - The quote page shows code, bonus and total when a bonus exists; the accept step says "You're accepting $243.60
    including a $11.60 bonus with code ABCFRIDAY". The code and bonus are stored on the quote (`promo_code`,
    `promo_bonus_cents`); `price_cents` is the total.
  - Not in the price report (`features.admin-pricing`).
- Validation messages: "Choose a device", "Choose a condition", "That promo code isn't recognised."
- Recycle-only quotes show "Free recycling" instead of a price.
- Unknown or malformed quote ids show the not-found page.
- Accepting needs a valid, unexpired, non-recycle quote that isn't already accepted.
- Tracking needs both the quote reference and the email used to accept; either alone reveals nothing.
- **Copy button.** Directly after the quote reference on the quote page there is a button (role=button) with the
  accessible name "Copy quote reference". Activating it copies the reference shown on the page to the clipboard and
  shows the text "Copied" in an element with role="status" for 2 seconds (±0.5 s). The status region is on the page
  before the click and its text becomes "Copied". If clipboard access is blocked or unsupported, no "Copied" text and
  no error are shown and the reference stays visible and selectable. The button follows the reference in Tab order
  and has a visible focus outline: `2px solid var(--brand)` (offset 2px). It changes no price, status or stored data.
  Code: `src/app/quote/[id]/copy-reference.tsx`; e2e: `e2e/copy-reference.spec.ts`. The reference element is the
  existing "Quote reference: …" line, test id `quote-reference`.
- **Print invoice button.** On an accepted quote only, the green accepted card has a `<button>` named "Print invoice"
  below "Track your trade-in". Activating it calls `window.print()` (browser print dialog) and changes no price, status
  or stored data. It has a visible focus outline (`2px solid var(--brand)`, offset 2px) and follows the Track link in Tab
  order. Quotes that are not accepted, and unknown or malformed ids (not-found page), have no button. No PDF, email,
  invoice number, tax or address.
  - **Print styles.** The invoice section (`data-testid="invoice"`) is `hidden` on screen and shown only with the
    Tailwind `print:` variant. When printing an accepted quote, the header, skip link, promo banner, footer, feedback
    button and the whole on-screen quote content (including the Print invoice button) are hidden with `print:hidden`
    (`src/app/layout.tsx`, `src/app/quote/[id]/page.tsx`).
  - **What is printed.** "Trade-in invoice" with quote reference, device, grade, date accepted and total (`price_cents`).
    If the quote has a promo code and bonus, it also shows the price before bonus, the promo code and the bonus
    (iPhone 14 128GB grade B with ABCFRIDAY: $232.00 + $11.60 = $243.60); without a promo code no promo lines appear.
  - Code: `src/app/quote/[id]/print-invoice-button.tsx`; e2e: `e2e/print-invoice.spec.ts` (uses
    `page.emulateMedia({ media: "print" })` and stubs `window.print`).
  - Test ids: `print-invoice` (button), `invoice`, `invoice-reference`, `invoice-device`, `invoice-grade`,
    `invoice-accepted`, `invoice-base`, `invoice-promo-code`, `invoice-bonus`, `invoice-total`.
- Test ids: `quote-card`, `quote-price`, `quote-expiry`, `quote-reference`, `copy-quote-reference` (Copy button),
  `copy-status` (role="status" region), `accepted-card`, `tracking`, `live-price`, `live-bonus`
  (form bonus line), `quote-promo`, `quote-promo-code`, `quote-bonus` (quote page), `accept-price`, `accept-promo`
  (accept step). Promo tests: `src/domain/pricing.test.ts`, `src/server/server.test.ts`,
  `src/server/trade-ins.test.ts`, `e2e/quote.spec.ts` (no e2e for recycle-only: no seeded device is below $5).

## Not yet built

- Emailing the quote or tracking link to the customer.
- Text (SMS) updates when the status changes.
- The customer approving or rejecting a regraded price online (today Support calls them).
