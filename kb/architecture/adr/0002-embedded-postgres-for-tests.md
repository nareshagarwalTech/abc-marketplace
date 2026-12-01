---
id: architecture.adr.0002
title: "ADR 0002: Embedded Postgres (PGlite) locally and in tests"
audience: internal
module: platform
owner: platform-team
status: current
updated: 2026-12-01
related: [architecture.data-model]
---

# ADR 0002: Embedded Postgres (PGlite) locally and in tests

**Decision.** When `DATABASE_URL` is not set, the app runs on PGlite (Postgres compiled to WebAssembly), migrated and
seeded on start. Neon is used in Vercel.

**Why.** Zero-setup development, the same SQL dialect as production, and fast isolated tests. Agents can run the
full test suite in a clean CI runner with no database service.

**Consequences.** Do not use Neon-only features. Transactions are avoided because the Neon HTTP driver does not
support them; use single statements or move to the Neon WebSocket driver if a transaction is needed.
