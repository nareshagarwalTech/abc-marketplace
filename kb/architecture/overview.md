---
id: architecture.overview
title: System overview
audience: internal
module: platform
owner: platform-team
status: current
updated: 2026-12-03
related: [architecture.data-model, architecture.conventions, standards.definition-of-done, features.feedback-button]
---

# System overview

| Layer      | Technology                                                             | Notes                                                                 |
| ---------- | ---------------------------------------------------------------------- | --------------------------------------------------------------------- |
| Web app    | Next.js 16 (App Router, Cache Components), React 19, TypeScript strict | One app for customers, buyers and staff                               |
| Styling    | Tailwind CSS 4 with design tokens in `src/app/globals.css`             | Use the tokens (`bg-surface`, `text-muted`, `btn`, `field`, `card`)   |
| Data       | Postgres via Drizzle ORM                                               | Neon in Vercel; embedded PGlite locally and in tests                  |
| Validation | zod at every boundary                                                  | Forms, URL params, env                                                |
| Hosting    | Vercel                                                                 | Preview deployment per pull request, Neon database branch per preview |
| CI         | GitHub Actions                                                         | format, lint, typecheck, unit, KB check, e2e with axe                 |

## Request flow

Page (Server Component) → `src/server/*` (business logic, takes a `Db`) → `src/domain/*` (pure rules) → database.
Mutations go through Server Actions in `src/app/**/actions.ts`, which validate input, call `src/server/*` and
return user-safe errors.

## Security model

- Admin pages and actions call `requireAdmin()`. Server Actions are public endpoints, so every one checks auth itself.
- Production target: SSO (OIDC) for staff. The demo uses a passcode.
- Security headers are set in `next.config.ts`.

## Configuration

Environment variables are validated with zod in `src/lib/env.ts` and read with `getEnv()`.

| Variable                           | Required               | Purpose                                                                                          |
| ---------------------------------- | ---------------------- | ------------------------------------------------------------------------------------------------ |
| `DATABASE_URL`                     | No (PGlite when unset) | Neon/Postgres connection string                                                                  |
| `PGLITE_DIR`                       | No                     | Directory for the embedded database                                                              |
| `ADMIN_PASSCODE`, `SESSION_SECRET` | Production             | Staff sign-in and session signing                                                                |
| `CONSOLE_URL`                      | No (deployed console)  | Citizen Development console: Request a change, What's new, feedback (`features.feedback-button`) |
| `FEEDBACK_TOKEN`                   | Production             | Shared key for posting customer feedback to the console; server only                             |

## Environments

| Env        | Database                           | URL                   |
| ---------- | ---------------------------------- | --------------------- |
| Local      | PGlite in memory (or `PGLITE_DIR`) | http://localhost:3000 |
| Preview    | Neon branch per PR                 | Vercel preview URL    |
| Production | Neon main                          | Vercel production URL |
