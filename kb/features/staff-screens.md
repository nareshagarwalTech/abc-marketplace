---
id: features.staff-screens
title: "Feature: department screens (Quotes, Trade-ins, Wholesale lots)"
audience: internal
module: admin
owner: platform-team
status: current
updated: 2026-12-02
related: [features.staff-portal, domain.trade-in-quotes, domain.payouts, domain.wholesale-listings]
---

# Feature: department screens

Each department works in its own screen in the staff portal (`features.staff-portal`). Every page and Server Action
starts with `await requireAdmin()`; Server Actions are in `src/app/admin/actions.ts`, row buttons in
`src/app/admin/(portal)/row-actions.tsx`.

## Quotes (Customer Support, `/admin/quotes`)

Search by customer email (contains) or quote reference (prefix), filter by status; newest 50 first. A quote's detail
page shows every lifecycle date, the final grade and price and the regrade reason. Logic: `searchQuotes` in
`src/server/trade-ins.ts`. Test id: `quote-row`.

## Trade-ins (Operations, `/admin/trade-ins`)

Three queues, oldest first: **waiting for the device** (Mark received), **received, to grade** (confirm the grade, or
choose another grade with a reason the customer sees), **graded, to pay** (Mark paid). A regrade reprices with the base
price locked in the quote. Steps can't be skipped or repeated. Logic: `markReceived`, `gradeTradeIn`, `markPaid`.
Test id: `trade-in`.

## Wholesale lots (Wholesale Sales, `/admin/lots`)

Buyer enquiries (Mark contacted, then Close) and every lot with its status (Mark sold). Logic:
`src/server/enquiries.ts`. Test ids: `enquiry-row`, `lot-row`.

Tests: `src/server/trade-ins.test.ts`, `e2e/journeys.spec.ts`.

## Not yet built

- Support: emailing a customer their quote; extending a quote's validity (money: high risk).
- Operations: photos attached to a regrade; bulk "mark received" for a delivery.
- Wholesale: creating a lot in the portal; minimum order quantity per lot; a CSV export from the staff Wholesale lots
  screen. (Buyers can already download open lots as CSV from `/listings`: see `features.listings-page`.)
- Audit trail of who did each step (the session knows who is signed in; nothing records it yet).
