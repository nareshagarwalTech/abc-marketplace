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

| Table               | Key columns                                                                  | Notes                              |
| ------------------- | ---------------------------------------------------------------------------- | ---------------------------------- |
| `devices`           | `id`, `brand`, `model`, `storage_gb`, `base_price_cents`, `active`           | Unique on brand + model + storage  |
| `grade_multipliers` | `grade` (A–D, PK), `multiplier_bps`, `updated_at`                            | 10000 bps = 100%                   |
| `quotes`            | `id` (uuid), `device_id`, `grade`, `price_cents`, `created_at`, `expires_at` | Price locked at creation           |
| `listings`          | `id`, `device_id`, `grade`, `quantity`, `unit_price_cents`, `status`         | Status `open`, `sold`, `withdrawn` |

Conventions: money is stored as integer **cents**; timestamps are `timestamptz`; enums are Postgres enums.
Seed data (`src/db/seed.ts`) is synthetic and idempotent.

**Changing the schema is high risk.** It requires a migration, a tech-lead approval of the plan, and backward-compatible
steps (add column → backfill → switch reads → drop old column in a later release).
