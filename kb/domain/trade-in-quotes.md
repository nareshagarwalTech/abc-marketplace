---
id: domain.trade-in-quotes
title: Trade-in quote rules
audience: internal
module: quotes
owner: pricing-team
status: current
updated: 2026-12-01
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
- Promotional uplifts (e.g. +10% for a model for a limited time).
