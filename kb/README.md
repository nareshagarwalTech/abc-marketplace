---
id: kb.readme
title: How this knowledge base works
audience: internal
module: kb
owner: platform-team
status: current
updated: 2026-12-01
related: []
---

# How this knowledge base works

This folder is ABC Co's single source of truth for **what the product does and why**. People and agents use it:

| Reader                | Uses it for                                                        |
| --------------------- | ------------------------------------------------------------------ |
| Story agent           | Grounding new Jira stories in existing rules and features          |
| Build agent           | Understanding the domain before changing code                      |
| Customer help chatbot | Answering customer questions (only `audience: customer` or `both`) |
| People                | Onboarding, reviews, support                                       |

## Folders

| Folder          | Contents                                                             | Typical audience |
| --------------- | -------------------------------------------------------------------- | ---------------- |
| `glossary.md`   | Business terms                                                       | both             |
| `domain/`       | Business rules (pricing, grading, quotes, payouts, wholesale)        | internal         |
| `features/`     | One file per shipped feature: what it does, where the code is, tests | internal         |
| `architecture/` | System overview, data model, conventions, decisions (ADRs)           | internal         |
| `standards/`    | Definition of done, security, accessibility                          | internal         |
| `support/`      | Customer help articles                                               | customer         |

## Frontmatter contract (checked in CI by `npm run kb:check`)

```yaml
---
id: domain.trade-in-quotes # unique, dot-separated, matches folder
title: Trade-in quotes
audience: internal | customer | both
module: quotes # quotes | grading | payouts | wholesale | admin | platform | kb
owner: pricing-team
status: current | deprecated
updated: 2026-12-01 # YYYY-MM-DD
related: [features.quote-page]
---
```

## Rules

1. **Every change that alters behaviour updates the KB in the same pull request.** A new feature adds a file in
   `features/`. A rule change edits `domain/`. A customer-visible change updates `support/`.
2. Write facts, not intentions. If something is planned but not built, put it under a `## Not yet built` heading.
3. Customer articles (`audience: customer`) must never mention internal systems, people, margins or code.
4. Keep numbers in one place. Rules live in `domain/`, and features link to them instead of repeating them.
5. Use `related:` to link documents so search can follow the graph.
