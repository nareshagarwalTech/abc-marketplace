# Testing

- **Every acceptance criterion → at least one test.** Name tests after the behaviour, and put the criterion
  number in the name when a story has numbered criteria: `test("AC2: shows quote expiry date", ...)`.
- Pure rules → Vitest next to the code (`src/domain/*.test.ts`).
- Business logic → Vitest with a real database: `createTestDb()` from `src/test/db.ts` (fresh seeded PGlite).
- User-visible behaviour → Playwright in `e2e/`, using `expectAccessible(page)` from `e2e/fixtures.ts` on every
  changed page. Prefer `getByRole`/`getByLabel`; add `data-testid` only for values (prices, counts).
- Next.js also renders a `role="alert"` route announcer: scope alert assertions, e.g. `page.locator("form").getByRole("alert")`.
- Streaming pages keep HTTP 200 for not-found; assert on the "Page not found" heading, not the status.
- Seed values are in `src/db/seed.ts`; state the arithmetic in a comment when asserting a computed price.
- Bugs: write the failing test **first**, run it to see it fail, then fix.
- Never delete, skip (`.skip`, `.only`), or loosen an existing test to get green.
