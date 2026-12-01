---
id: standards.definition-of-done
title: Definition of done
audience: internal
module: platform
owner: platform-team
status: current
updated: 2026-12-01
related: [standards.security, standards.accessibility, architecture.conventions]
---

# Definition of done

A story is done when **all** of these are true:

1. Every acceptance criterion has at least one automated test, named so the PR can map criterion → test.
2. `npm run verify` passes (lint, typecheck, unit tests, KB check), and `npm run e2e` passes.
3. User-visible changes have a Playwright test, including an accessibility (axe) check of the changed page.
4. The knowledge base is updated in the same PR: a feature doc in `kb/features/`, a rule change in `kb/domain/`,
   and a customer article in `kb/support/` if customers see the change.
5. No new dependencies unless listed in `allowed-deps.json`.
6. The PR uses the template, links the Jira story and states the risk tier.
7. A person has reviewed and merged it. Agents never merge.

## Risk tiers

| Tier   | Examples                                                                        | Extra gate                                |
| ------ | ------------------------------------------------------------------------------- | ----------------------------------------- |
| Low    | Copy, styling, new read-only page, new filter                                   | none                                      |
| Medium | New write path, new route handler, new table column                             | reviewer checks migration and auth        |
| High   | Pricing rules, payouts, auth, deleting data, schema changes to existing columns | tech lead approves the plan before coding |
