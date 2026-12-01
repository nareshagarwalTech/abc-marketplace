---
id: architecture.adr.0001
title: "ADR 0001: Next.js App Router with Server Actions"
audience: internal
module: platform
owner: platform-team
status: current
updated: 2026-12-01
related: [architecture.overview]
---

# ADR 0001: Next.js App Router with Server Actions

**Decision.** One Next.js app serves customers, buyers and staff. Mutations use Server Actions, not a separate API.

**Why.** Small team, one deployable, type safety end to end, preview deployments per PR.

**Consequences.** Server Actions are public endpoints, so each one validates input and checks authorization.
Public APIs for partners, if needed later, are added as route handlers under `src/app/api/`.
