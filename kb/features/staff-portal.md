---
id: features.staff-portal
title: "Feature: staff portal and dashboard"
audience: internal
module: admin
owner: platform-team
status: current
updated: 2026-12-03
related: [features.admin-pricing, domain.trade-in-quotes, standards.security]
---

# Feature: staff portal and dashboard

**What it does.** ABC Co staff sign in at `/admin/login` as themselves (demo: pick your name; one shared passcode) and
work in one portal with a screen per department. The dashboard shows how the business is doing.

| Item         | Location                                                                                        |
| ------------ | ----------------------------------------------------------------------------------------------- |
| Staff list   | `src/lib/staff.ts` (name, department, title; fictional people)                                  |
| Session      | `src/lib/auth.ts` (**protected path**): signed cookie naming the staff member; `requireStaff()` |
| Portal frame | `src/app/admin/(portal)/layout.tsx` (who is signed in, navigation, sign out)                    |
| Dashboard    | `src/app/admin/(portal)/page.tsx`, figures in `src/server/dashboard.ts`                         |
| Tests        | `src/server/dashboard.test.ts`, `e2e/staff.spec.ts`                                             |

## Asking for changes, and seeing what shipped

- **Request a change** (portal header, `request-change.tsx`) opens the Citizen Development console at `/intake` as the
  same person, with the current screen as context. The console's story agent drafts a story from it.
- **What's new** (`/admin/whats-new`) lists stories Claude built and our team merged, with who asked and who approved,
  read from the console's feed (`CONSOLE_URL/api/shipped`, `src/server/shipped.ts`). If the console can't be reached,
  the page says so and everything else works.
- **Built by Claude** notes on each screen (`shipped-here.tsx`) show shipped stories for that screen's modules.
- Customers have no chat: they send feedback with the **Send feedback** button, which the console groups for the
  product owner (see `features.feedback-button`).

`CONSOLE_URL` (not a secret) defaults to the deployed console.

## Dashboard figures

- **Quotes, last 7 days** and the change against the week before.
- **Acceptance rate, 30 days**: quotes created in the last 30 days that the customer accepted.
- **Paid out, 30 days** and the average payout per trade-in.
- **Open wholesale stock**: value (quantity × unit price) of open lots, number of lots, new enquiries.
- **Quotes per day** (30-day chart, with an accessible table), **trade-ins in progress** by status, **regrade rate**,
  **most quoted devices**, and **needs attention** (received but not graded for 2+ days, graded but not paid for 2+
  days, new enquiries).

## Departments and people (demo)

Pricing Ops (Priya Shah), Customer Support (Maya Lopez), Operations (Leo Martins), Wholesale Sales (Ivy Chen),
Product (Sam Rivera), Engineering (Alex Chen, Dana Okafor), Quality (Taylor Brooks).

## Not yet built

- A weekly email of the dashboard figures.
- Margin by brand (wholesale unit price against the trade-in payout).
- Date range picker on the dashboard.
- Roles: every signed-in staff member sees every screen.
