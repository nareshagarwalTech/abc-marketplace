---
id: domain.wholesale-listings
title: Wholesale listings
audience: internal
module: wholesale
owner: sales-team
status: current
updated: 2026-12-01
related: [features.listings-page, standards.security, glossary]
---

# Wholesale listings

Inspected devices are grouped into **lots**: the same model, storage and grade, sold to business buyers at a unit price.

| Field      | Rule                                                                         |
| ---------- | ---------------------------------------------------------------------------- |
| Status     | `open` (buyable), `sold`, `withdrawn`. Only `open` lots are shown to buyers. |
| Quantity   | Number of units in the lot, whole number > 0                                 |
| Unit price | Price per device, in cents                                                   |
| Ordering   | By brand, then model, then unit price (cheapest first)                       |

Buyers can filter by **brand** and **grade**. Invalid filter values are ignored, not errors.

**Enquiries.** A buyer can enquire about an open lot (company, email, units up to the lot's quantity, optional
message). Wholesale Sales sees enquiries in the staff portal and marks them `contacted`, then `closed`
(`listing_enquiries`).

## "New" badge

An open lot shows a **New** badge when it was listed within the last 48 hours, **inclusive** (a lot listed exactly
48 hours ago is still new). The window is fixed, not configurable. A missing, invalid or future listed-at timestamp
is never new. The badge is display only: it does not change filtering, ordering or which lots are shown. The listed-at
time is the lot's creation time. Rule: `isNewListing` in `src/server/listings.ts`.

## CSV export

Buyers can download the open lots they are looking at as `open-lots.csv`.

- Columns, in order: Brand, Model, Storage (GB), Grade, Quantity, Unit price (USD).
- The file holds exactly the lots the filters on the page select, in the same order. With no matching lots it holds
  only the header row.
- Unit price is a plain number in dollars with two decimals (for example `265.00`), not a formatted currency string,
  so spreadsheets can calculate with it.
- Any value starting with `=`, `+`, `-` or `@` is prefixed with an apostrophe so spreadsheets never run it as a
  formula (see `standards.security`).

## Not yet built

- Buyer accounts and checkout (buyers enquire and sales follows up today).
- Minimum order quantities.
