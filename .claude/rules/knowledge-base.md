# Knowledge base upkeep

The KB (`kb/`) is read by the story agent, the build agent and the console's **Ask chat** (staff questions about the
product). Stale docs cause wrong stories and wrong answers to staff, so keeping it current is part of every change.

- New feature → new `kb/features/<feature>.md` (copy the structure of `kb/features/quote-page.md`: what it does,
  file table, behaviour, test ids).
- Changed business rule → edit the rule in `kb/domain/` (numbers live there only) and remove the item from its
  `## Not yet built` list if you built it.
- Customers will see the change → update or add an article in `kb/support/` (`audience: customer`). Plain language,
  no code, no internal names, no field names.
- Update `updated:` to today's date in every doc you touch; keep `related:` ids valid.
- `npm run kb:check` must pass (part of `npm run verify`).
