---
id: features.listings-page
title: "Feature: wholesale lots page"
audience: internal
module: wholesale
owner: sales-team
status: current
updated: 2026-12-30
related: [domain.wholesale-listings, domain.grading, standards.security]
---

# Feature: wholesale lots page

**What it does.** Business buyers browse open lots, filter them by brand and grade, and download the filtered lots as
a CSV file (`open-lots.csv`) with the **Download CSV** link next to **Apply**.

| Item           | Location                                                                                                                |
| -------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Page           | `src/app/listings/page.tsx` (filters are a GET form, so URLs are shareable: `/listings?brand=Apple&grade=A`)            |
| Filter form    | `src/app/listings/filters-form.tsx` (client component; navigates with `router.push`)                                    |
| CSV route      | `src/app/api/listings/csv/route.ts` (`GET /api/listings/csv?brand=&grade=`, public like the page)                       |
| Business logic | `src/server/listings.ts` (`searchOpenListings`, `listBrands`, `listingFilters`, `isNewListing`, `buildOpenListingsCsv`) |
| CSV rules      | `src/domain/csv.ts` (`escapeCsvCell`, `toCsv`)                                                                          |
| Data           | `listings` joined to `devices`                                                                                          |
| Unit tests     | `src/server/server.test.ts`, `src/domain/csv.test.ts`                                                                   |
| Enquiry page   | `src/app/listings/[id]/enquire/page.tsx`, form `enquiry-form.tsx`, action `src/app/listings/actions.ts`                 |
| Enquiry logic  | `src/server/enquiries.ts` (`createEnquiry`, `getOpenLot`)                                                               |
| E2E tests      | `e2e/listings.spec.ts`, `e2e/journeys.spec.ts`                                                                          |

**Download CSV.** It is a plain link (not a button) whose address carries the filters currently applied, so the file
matches the table on screen. It uses the same search as the table, and invalid filter values are ignored. The
response is sent as an attachment and is not cached. Columns and escaping rules are in `domain.wholesale-listings`.
It is styled with `btn-secondary` alone, like the other secondary buttons. Do not add `btn` to it: both classes set
colours, so the winner depends on CSS order and the link can render white text on a white background.

**Clear filters.** A **Clear filters** link sits right after **Apply** (before **Download CSV**) only when a valid brand
or grade filter is applied. With no filters, or only invalid values such as `?grade=Z` (ignored, see
`domain.wholesale-listings`), it is not shown. It is a plain `next/link` to `/listings`, so it navigates client-side:
the dropdowns return to "All brands" / "All grades" (both selects are keyed on the applied brand and grade together, so any unapplied choice in either one is discarded too), the
count live region updates in place, and Download CSV has no filter parameters. It is styled with `btn-secondary`
alone, not together with `btn`, like Download CSV. Test id: `clear-filters`.

Test ids: `listing-row`, `new-badge`, `lot-count` (the count line), `clear-filters`. The table has a visually hidden caption for screen readers.

**"New" badge.** A row shows a **New** badge next to the device name when the lot was listed within the last 48 hours,
inclusive (rule in `domain.wholesale-listings`). The badge is text with a visible border in the brand colour, so it is
not conveyed by colour alone and is read by screen readers as "New". It does not affect filters or ordering. The seed
data (`src/db/seed.ts`) lists lots at different ages, relative to seeding time, plus a sold and a withdrawn lot that are
never shown.

**Behaviour.**

- Above the table a line shows how many open lots match the current filters: "N open lots", or "1 open lot".
- The count sits in a polite live region (`role="status"`) that stays on the page while filters change, so screen
  readers announce the new count. This works because the filter form (`filters-form.tsx`, a client component)
  navigates client-side and updates the region in place. Without JavaScript it falls back to a normal GET
  submit (full page load), where the count is shown but not announced.
- When no lots match, the count line is hidden and the page shows "No open lots match these filters." in the same
  live region.
- The count is the number of lots only. Totals of units or value are not shown.

The Grade column shows the letter and its label, e.g. "C – Heavy wear", built by `formatGradeWithLabel` in
`src/domain/pricing.ts` from `GRADE_LABELS` (the same labels the quote form uses; see `domain/grading.md`).
