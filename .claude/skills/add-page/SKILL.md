---
name: add-page
description: Recipe for adding a page, Server Action form, or route handler (API/download) that matches this codebase's patterns. Use when a story needs a new screen, form or endpoint.
---

# Add a page, form or route handler

## Data page (`src/app/<route>/page.tsx`)

```tsx
import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { getDb } from "@/db/client";

export const metadata: Metadata = { title: "<Title>" };

export default function Page({ searchParams }: PageProps<"/<route>">) {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold"><Title></h1>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <Content searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Content({ searchParams }: Pick<PageProps<"/<route>">, "searchParams">) {
  await connection();
  const sp = await searchParams;           // validate with a zod schema from src/server/*
  const rows = await listSomething(await getDb() /*, filters */);
  return <>{/* render */}</>;
}
```

Admin pages: call `await requireAdmin()` inside the async component, after `connection()`.

## Form with a Server Action

- `src/app/<route>/actions.ts`: `"use server"`, signature `(prev: State, formData: FormData) => Promise<State>`,
  validate with zod `safeParse`, call `src/server/*`, `catch` → `{ error: toUserMessage(e, "<name>") }`,
  `redirect()` **outside** the try/catch. Admin actions start with `await requireAdmin()`.
- `src/app/<route>/<name>-form.tsx`: `"use client"`, `useActionState`, errors in `<p role="alert">`.

## Route handler (API or download)

```ts
// src/app/api/<name>/route.ts
import { connection } from "next/server";

export async function GET(request: Request) {
  await connection();
  const url = new URL(request.url);
  // parse url.searchParams with zod; call src/server/*
  return new Response(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="<name>.csv"',
    },
  });
}
```

## Navigation

Add top-level pages to `NAV` in `src/app/layout.tsx` only if the story asks for it.

## Then

Unit-test the `src/server/*` function with `createTestDb()`, e2e-test the page, update `kb/features/`.
