---
id: domain.trade-in-quotes
title: Trade-in quote rules
audience: internal
module: quotes
owner: pricing-team
status: current
updated: 2026-12-03
related:
  [
    domain.grading,
    domain.payouts,
    features.quote-page,
    features.admin-pricing,
    features.staff-portal,
    support.faq-trade-in,
  ]
---

# Trade-in quote rules

## How a quote is priced

1. Start from the device's **base price** (grade A price for that model and storage size).
2. Multiply by the **grade multiplier** for the chosen condition (see `domain/grading.md`).
3. **Round down to a whole dollar.**
4. If the result is **below $5**, the quote becomes **recycle only**: price $0, free recycling.

Example: iPhone 14 128GB, base $290, grade B (80%) = $232.00.

Code: `src/domain/pricing.ts` (`calculateQuotePriceCents`). Tests: `src/domain/pricing.test.ts`.

## Promo bonus

A customer can enter a **promo code** on the quote form. Today there is one code, **ABCFRIDAY**.

- The bonus is **5% of the computed price**, applied **after** the grade multiplier and the whole-dollar rounding,
  **rounded to the nearest cent**. The quote total is the computed price plus the bonus.
- Example: iPhone 14 128GB grade B $232.00 + $11.60 = **$243.60**. Grade A $290.00 + $14.50 = $304.50. Grade C
  $159 (159.50 rounded down) + $7.95 = $166.95.
- The code is case-insensitive and spaces around it are ignored. An empty code means no bonus.
- A code other than ABCFRIDAY is **rejected**: no quote is created and the form shows "That promo code isn't
  recognised." next to the field, keeping what was typed.
- **Recycle-only** quotes (price below $5) get **no bonus**; the quote still says "Free recycling" and records no code.
- The code and bonus are stored on the quote (`promo_code`, `promo_bonus_cents`), and `price_cents` is the total
  including the bonus, so acceptance, tracking and payouts use the total.
- On **regrade** the bonus is recomputed on the regraded price with the same rule (`final_price_cents` includes it).
  If the regraded price is below $5 there is no bonus.
- No expiry date and no use limit in this version.
- The price report (`features.admin-pricing`) shows base-price-derived prices only and does **not** include promo
  bonuses.

Code: `PROMO_CODES`, `normalizePromoCode`, `applyPromoBonus` in `src/domain/pricing.ts`, shared by the quote form,
`createQuote` and the regrade in `src/server/trade-ins.ts`, so the live "Your price" equals the server price.

## Validity

- A quote is valid for **14 days** from creation (`QUOTE_VALIDITY_DAYS`).
- It is expired from the exact expiry instant onwards.
- The customer sees "Valid until <date> (N days left)". After expiry they must request a new quote.
- Prices are locked at creation. A later change to base prices or multipliers does **not** change existing quotes.

## Eligibility

- Only **active** devices can be quoted. Inactive devices are hidden from the quote form and rejected by the server.
- One quote is for one device. There is no basket yet.

## Trade-in lifecycle

After a quote, a trade-in moves through these statuses (`quotes.status`):

| Status     | Meaning                                                        | Set when                                    |
| ---------- | -------------------------------------------------------------- | ------------------------------------------- |
| `quoted`   | Price shown; nothing promised yet. Expires after 14 days.      | Quote created                               |
| `accepted` | The customer accepted, gave an email and chose a payout method | Customer accepts within the validity window |
| `received` | The device arrived at ABC Co                                   | Operations books it in                      |
| `graded`   | Inspected; `final_grade` and `final_price_cents` set           | Operations grades it (may regrade)          |
| `paid`     | Payout sent                                                    | Payout run                                  |

Payout methods today: **bank transfer** or **cheque** (`payout_method`). Timestamps per step: `accepted_at`,
`received_at`, `graded_at`, `paid_at`.

## Regrade (process rule, partly manual today)

If inspection finds a different grade, the payout is recalculated with the multiplier for the inspected grade and the
**base price locked in the original quote**. The customer can accept the new price or ask for the device back for free.
The inspected grade, new price and reason are stored (`final_grade`, `final_price_cents`, `regrade_reason`).

## Not yet built

- Emailing a quote to the customer.
- Extending a quote's validity.
- Multi-device quotes (basket).
- Other promotional uplifts (e.g. +10% for a model for a limited time).
- Promo code expiry dates, per-customer or total use limits, and any code besides ABCFRIDAY.
