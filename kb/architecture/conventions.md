---
id: architecture.conventions
title: Code conventions and recipes
audience: internal
module: platform
owner: platform-team
status: current
updated: 2026-12-01
related: [architecture.overview, standards.definition-of-done]
---

# Code conventions and recipes

## Folders

| Folder                       | Put here                                                                             |
| ---------------------------- | ------------------------------------------------------------------------------------ |
| `src/app/<route>/page.tsx`   | Pages. Keep thin: read params, call `src/server/*`, render.                          |
| `src/app/<route>/actions.ts` | Server Actions (`"use server"`). Validate with zod, check auth, call `src/server/*`. |
| `src/app/<route>/*-form.tsx` | Client components (`"use client"`) using `useActionState`.                           |
| `src/server/`                | Business logic. Functions take `db: Db` as the first argument so they are testable.  |
| `src/domain/`                | Pure rules and constants. No I/O.                                                    |
| `src/lib/`                   | Cross-cutting helpers (env, auth, errors, money).                                    |
| `e2e/`                       | Playwright specs.                                                                    |

## Pages that read data (Cache Components)

Wrap data-reading parts in `<Suspense>` and call `await connection()` first, so they render per request:

```tsx
export default function Page() {
  return (
    <Suspense fallback={<p className="text-muted">Loading…</p>}>
      <Data />
    </Suspense>
  );
}
async function Data() {
  await connection();
  const rows = await listSomething(await getDb());
  return <List rows={rows} />;
}
```

## Route handlers (API)

`src/app/api/<name>/route.ts`, `await connection()` first, validate input with zod, return `Response.json`.
For downloads (e.g. CSV) set `Content-Type` and `Content-Disposition` headers.

## Errors

Throw `DomainError(code, userMessage)` for expected business errors. Convert errors with `toUserMessage()` in actions.
Never show raw error messages to users.

## Money and dates

Use `formatCents()` and `formatDate()` from `src/lib/money.ts`. Dates display in US Central time.
