---
id: architecture.data-model
title: Data model
audience: internal
module: platform
owner: platform-team
status: current
updated: 2026-12-01
related: [architecture.overview, domain.trade-in-quotes, domain.wholesale-listings]
---

# Data model

Source of truth: `src/db/schema.ts`. Migrations: `drizzle/` (generated with `npm run db:generate`; never edited by hand).

| Table               | Key columns                                                                                                                                                                                                                           | Notes                                                           |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| `devices`           | `id`, `brand`, `model`, `storage_gb`, `base_price_cents`, `active`                                                                                                                                                                    | Unique on brand + model + storage                               |
| `grade_multipliers` | `grade` (A–D, PK), `multiplier_bps`, `updated_at`                                                                                                                                                                                     | 10000 bps = 100%                                                |
| `quotes`            | `id` (uuid), `device_id`, `grade`, `price_cents`, `created_at`, `expires_at`, `customer_email`, `status`, `payout_method`, `accepted_at`, `received_at`, `graded_at`, `paid_at`, `final_grade`, `final_price_cents`, `regrade_reason` | Price locked at creation; lifecycle in `domain.trade-in-quotes` |
| `listings`          | `id`, `device_id`, `grade`, `quantity`, `unit_price_cents`, `status`                                                                                                                                                                  | Status `open`, `sold`, `withdrawn`                              |
| `listing_enquiries` | `id`, `listing_id`, `company`, `email`, `quantity`, `message`, `status`, `created_at`                                                                                                                                                 | Buyer interest in a lot; status `new`, `contacted`, `closed`    |

Conventions: money is stored as integer **cents**; timestamps are `timestamptz`; enums are Postgres enums.
Seed data is synthetic and idempotent: the base catalogue (`src/db/seed.ts`, which tests rely on) plus a demo business
(`src/db/demo-data.ts`: more devices, 90 days of quotes through the lifecycle, more lots, enquiries; fixed random seed,
dates relative to today, emails on `example.com`).

**Changing the schema is high risk.** It requires a migration, a tech-lead approval of the plan, and backward-compatible
steps (add column → backfill → switch reads → drop old column in a later release).
