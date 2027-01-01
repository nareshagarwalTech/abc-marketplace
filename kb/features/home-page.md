---
id: features.home-page
title: "Feature: home page and brand"
audience: internal
module: platform
owner: platform-team
status: current
updated: 2026-12-04
related: [features.promo-banner, features.quote-page, domain.grading, domain.payouts, support.faq-trade-in]
---

# Feature: home page and brand

**What it does.** The home page sells the trade-in service: a hero with an instant-price form, ABC Co's promises,
popular phones with their best price, how it works, a condition guide, payout options, common questions, and links
to wholesale.

| Item           | Location                                                                                       |
| -------------- | ---------------------------------------------------------------------------------------------- |
| Page           | `src/app/page.tsx`                                                                             |
| Hero form      | `QuoteForm` with `compact` (`src/app/quote/quote-form.tsx`): same action as the quote page     |
| Logo           | `src/components/brand/logo.tsx` (`LogoMark`, `Logo`), favicon `src/app/icon.svg`               |
| Header, footer | `src/app/layout.tsx`, `src/app/site-nav.tsx`                                                   |
| Theme          | Standard UI: `src/standard-ui/` (tokens, theme, components), imported by `src/app/globals.css` |

**Rules**

- **Popular phones** are the 8 active phones with the highest best price. The "Up to" price is
  `bestOfferCents` (`src/domain/pricing.ts`): the highest grade price under the normal quote rule, so it is never
  more than a customer can actually get. Phones whose best price is below the $5 minimum are left out. Each card
  links to `/quote?device=<id>`.
- **Promises and answers** must match the knowledge base: 14-day price lock, free shipping or partner-store drop-off,
  payment within 2 business days of inspection by bank transfer or cheque, free recycling under $5, and a free return
  if the customer doesn't accept a regraded price (`support.faq-trade-in`, `support.faq-payouts`). Don't add claims
  the knowledge base doesn't state.
- **Brand.** Logo: a phone inside a circular renew arrow. Colours and type are Standard UI (`standards.interface`):
  `primary` for the logo, bold bands and main buttons, `primary-soft` for soft fills, `highlight` for the one thing to
  notice (the price-lock badge, the closing call to action). Type: the system font.
- During the Black Friday dates a dismissible banner sits above the header on every public page
  (`features.promo-banner`). It does not change the header links or their order.
- The header's "Get a quote" link is styled as the main button; the header links' names and order are fixed by
  `e2e/header.spec.ts`. There is no Help or chat link: customers use the feedback button (`features.feedback-button`).

## Not yet built

- Real phone photos (cards use an icon).
- Customer reviews.
