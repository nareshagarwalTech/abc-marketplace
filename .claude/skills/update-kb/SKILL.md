---
name: update-kb
description: Update the knowledge base after a code change - feature docs, business rules, customer help articles - with valid frontmatter. Use after implementing a story or fixing a bug that changes behaviour.
---

# Update the knowledge base

1. Look at `git diff --stat` and the story to decide what changed for **people**: a new capability, a changed rule,
   something customers see.
2. **Feature doc** (`kb/features/<feature>.md`): create or update. Sections: what it does; a file table (page,
   action, logic, data, unit tests, e2e tests); behaviour bullets (messages, limits, test ids); `## Not yet built`.
3. **Rule doc** (`kb/domain/*.md`): change the rule where it lives. Numbers live only here. Remove an item from
   `## Not yet built` once it is built.
4. **Customer article** (`kb/support/*.md`, `audience: customer`): only if customers see the change. Plain
   language, second person, no code/field/system names. Answer the question a customer would actually ask.
5. Frontmatter: `id` matches folder prefix, `updated:` is today, `related:` ids exist, `audience` is right.
6. Run `npm run kb:check` and fix every error.

Template for a new feature doc:

```markdown
---
id: features.<slug>
title: "Feature: <name>"
audience: internal
module: <quotes|grading|payouts|wholesale|admin|platform>
owner: <team>
status: current
updated: <YYYY-MM-DD>
related: [<domain ids>]
---

# Feature: <name>

**What it does.** <one or two sentences>

| Item | Location |
| --- | --- |
| Page | `src/app/...` |
| Business logic | `src/server/...` |
| Unit tests | `src/...test.ts` |
| E2E tests | `e2e/...spec.ts` |

**Behaviour**

- ...
```
