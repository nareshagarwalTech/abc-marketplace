# ABC Co marketplace (synthetic client app)

ABC Co is a **fictional** device re-commerce company: consumers trade in used phones, and business buyers purchase
graded devices wholesale. All data is synthetic.

This repository is the "client application" that the [Citizen Development Agent](https://github.com/nareshagarwalTech/citizen-dev-agent)
changes: business users request features in plain English, the agent writes a Jira story grounded in `kb/`, builds
it here as a pull request, and fixes bugs testers raise.

## Features

| Area                                           | Route                   | Docs                           |
| ---------------------------------------------- | ----------------------- | ------------------------------ |
| Instant trade-in quote (14-day validity)       | `/quote`, `/quote/[id]` | `kb/features/quote-page.md`    |
| Wholesale lots with brand/grade filters        | `/listings`             | `kb/features/listings-page.md` |
| Pricing admin (base prices, grade multipliers) | `/admin/pricing`        | `kb/features/admin-pricing.md` |
| Health check                                   | `/api/health`           |                                |

## Run locally

```bash
npm install
npm run dev        # http://localhost:3000, embedded Postgres (PGlite), seeded on start
```

Admin passcode in development: `admin-dev-passcode` (production requires `ADMIN_PASSCODE` and `SESSION_SECRET`).

## Quality gates

| Command            | What                                                                           |
| ------------------ | ------------------------------------------------------------------------------ |
| `npm run verify`   | lint + typecheck + unit tests + knowledge-base check                           |
| `npm run e2e`      | Playwright end-to-end tests with axe accessibility checks (builds first in CI) |
| `npm run kb:check` | Knowledge base frontmatter, links, and code paths that still exist             |

CI runs all of these on every pull request (`.github/workflows/ci.yml`).

## Structure

```
src/app/        pages, Server Actions, client forms
src/server/     business logic (takes a Db, unit-tested against PGlite)
src/domain/     pure business rules (pricing, grades)
src/db/         Drizzle schema, client, seed
drizzle/        generated SQL migrations
e2e/            Playwright specs
kb/             knowledge base (source of truth for agents and the console's Ask chat)
```

## Deploy (Vercel + Neon)

Connect the repo in Vercel and add the Neon integration (database branch per preview). `vercel.json` runs
migrations and the idempotent seed before `next build`. Set `ADMIN_PASSCODE` and `SESSION_SECRET` in Vercel.
