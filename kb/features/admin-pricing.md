---
id: features.admin-pricing
title: "Feature: pricing admin"
audience: internal
module: admin
owner: pricing-team
status: current
updated: 2026-12-03
related: [domain.grading, domain.trade-in-quotes, standards.security]
---

# Feature: pricing admin

**What it does.** Staff sign in and change base prices per device and the multiplier per grade. New quotes use the
new values immediately. Existing quotes keep their locked price.

| Item           | Location                                                                                    |
| -------------- | ------------------------------------------------------------------------------------------- |
| Sign-in        | Staff portal sign-in (see `features.staff-portal`), `src/lib/auth.ts` (**protected path**)  |
| Page           | `src/app/admin/(portal)/pricing/page.tsx`, forms in `pricing-forms.tsx`, `last-changed.tsx` |
| Server Actions | `src/app/admin/actions.ts`, every action starts with `await requireAdmin()`                 |
| Business logic | `src/server/pricing-admin.ts`                                                               |
| E2E tests      | `e2e/admin.spec.ts`                                                                         |
| Price report   | `src/app/admin/(portal)/pricing/report/page.tsx`, data from `getPriceReport`                |

**Last-changed time.** The grade multipliers are shown in a table with the columns Grade, Multiplier and Last changed.
Each row shows when that grade's multiplier was last saved (`grade_multipliers.updated_at`), in a `<time>` element.
Times are always shown in US Central time with the zone abbreviation (for example "Dec 1, 2026, 3:04:05 PM CST"),
whatever the viewer's own timezone, via `formatDateTime` in `src/lib/money.ts`. If a row has no date the cell reads
"Not recorded" (`last-changed.tsx`). Saving one grade changes only that grade's time. Base prices do not show a time.

**Guardrails**

- Base price is capped at **$2,000** (`MAX_BASE_PRICE_CENTS`) to stop fat-finger errors.
- **Large change confirmation.** A new base price that differs from the current one by **more than 25%** (up or
  down) is not saved until staff confirm. Exactly 25% saves straight away. The comparison uses integer cents:
  `abs(new - old) * 100 > old * 25` (`requiresPriceConfirmation` in `src/domain/pricing.ts`; the threshold is a
  constant, not configurable). The cap and input validation run first, so an invalid or over-cap value shows its
  normal error and never the confirmation.
  - **Server-side check:** `updateBasePrice` in `src/server/pricing-admin.ts` loads the current price and throws
    `ConfirmationRequiredError` (old, new, percent) unless called with `confirmed: true`; nothing is saved. The
    Server Action reads the `confirm` form field, so posting without it cannot skip the check.
  - **UI:** `pricing-forms.tsx` shows an `alertdialog` ("Confirm large price change") that names the device (the same
    label as the row, e.g. "Apple iPhone 13 128GB") with the old price, new price and percentage. Focus moves to it, Tab reaches **Confirm price change** and **Cancel**, Escape or Cancel closes
    it and returns focus to the input with the entered value kept. The input is read-only while the dialog is open.
  - **Current price of $0:** there is no percentage, so any positive new price needs confirmation (shown as "no
    percentage") and $0 to $0 does not.
  - Test ids: `price-confirm-dialog`, `price-confirm-old`, `price-confirm-new`, `price-confirm-percent`. Tests:
    `src/domain/pricing.test.ts`, `src/server/server.test.ts` (pricing admin), `e2e/admin.spec.ts`.
- Multipliers are whole percentages from 0 to 100.
- The admin session is a signed http-only cookie valid for 8 hours. The demo uses a passcode; the production design
  uses SSO (`architecture/overview.md`).

## Price report (read-only)

`/admin/pricing/report` (linked as "Price report" from the pricing admin page) shows one row per **active** device:
brand, model, storage, base price and the price a customer would be offered for grades A to D. It has no export and
no edit controls, and it shows no price history or inactive devices.

- **Access:** the page calls `await requireAdmin()` before reading data, so without a session it redirects to
  `/admin/login` and no pricing data is rendered.
- **Calculation:** `getPriceReport` in `src/server/pricing-admin.ts` reads active devices and the current
  multipliers and calls `calculateQuotePriceCents` for every cell, so it matches quotes exactly (base price x
  multiplier, rounded down to a whole dollar; see `domain/trade-in-quotes.md`). Nothing is stored; every load reads
  current values, so base price or multiplier changes show on the next reload.
- **Promo bonuses are not included.** The report shows the price before any promo code (e.g. ABCFRIDAY); a customer
  who enters a code is offered 5% more (`domain.trade-in-quotes`).
- **Recycle only:** a result below the $5 minimum payout (calculated as 0) is shown as "Recycle only" instead of a price.
- **Empty state:** with no active devices the page shows "There are no active devices to report on." instead of a table.
- **Accessibility:** the table has a (screen-reader-only) caption, `th scope="col"` column headers and the model as a
  row header.
- Example with default multipliers: iPhone 14 128GB at $290 is A $290, B $232, C $159 (159.50 rounded down), D $58.
- Test ids: `price-report` (table), `price-report-row`. Tests: `src/server/server.test.ts` ("price report"),
  `e2e/price-report.spec.ts`. The empty state is covered at the data level only (no rows); e2e shares one database
  so it cannot deactivate every device.

## Not yet built

- Audit history of price changes (who changed what, when).
- Approval by a second person for large price changes (the 25% confirmation above is a single-person check).
