# Coding standards

- TypeScript strict. No `any`, no `@ts-ignore`, no non-null `!` on external data.
- Follow the layering in `kb/architecture/conventions.md`: pages stay thin, logic in `src/server/`, rules in `src/domain/`.
- `src/server/*` functions take `db: Db` first so they can be unit-tested against PGlite.
- Validate every boundary with zod (form data, `searchParams`, route-handler input). zod 4 syntax: `z.url()`,
  `z.uuid()`, `{ error: "message" }`.
- Data-reading UI uses the Cache Components pattern: `<Suspense>` around an async component that calls
  `await connection()` first. Read `node_modules/next/dist/docs/` before using an unfamiliar Next.js API.
- Expected business failures throw `DomainError(code, userMessage)`. Actions return `toUserMessage(error, context)`.
- Money is integer cents; display with `formatCents`. Dates display with `formatDate` (US Central).
- Use the design tokens and component classes in `src/app/globals.css` (`btn`, `btn-secondary`, `field`, `card`,
  `label`, `text-muted`, `bg-surface`, `border-line`). No new colours.
- Keep functions small and named for the business concept (`calculateQuotePriceCents`, not `calc`).
- Comments explain *why*, and link the KB doc for business rules.
- Format with Prettier (print width 120).
