---
id: features.admin-pricing
title: "Feature: pricing admin"
audience: internal
module: admin
owner: pricing-team
status: current
updated: 2026-12-01
related: [domain.grading, domain.trade-in-quotes, standards.security]
---

# Feature: pricing admin

**What it does.** Staff sign in and change base prices per device and the multiplier per grade. New quotes use the
new values immediately. Existing quotes keep their locked price.

| Item           | Location                                                                    |
| -------------- | --------------------------------------------------------------------------- |
| Sign-in        | `src/app/admin/login/*`, session in `src/lib/auth.ts` (**protected path**)  |
| Page           | `src/app/admin/pricing/page.tsx`, forms in `pricing-forms.tsx`              |
| Server Actions | `src/app/admin/actions.ts`, every action starts with `await requireAdmin()` |
| Business logic | `src/server/pricing-admin.ts`                                               |
| E2E tests      | `e2e/admin.spec.ts`                                                         |

**Guardrails**

- Base price is capped at **$2,000** (`MAX_BASE_PRICE_CENTS`) to stop fat-finger errors.
- Multipliers are whole percentages from 0 to 100.
- The admin session is a signed http-only cookie valid for 8 hours. The demo uses a passcode; the production design
  uses SSO (`architecture/overview.md`).

## Not yet built

- Audit history of price changes (who changed what, when).
- Approval step for large price changes.
