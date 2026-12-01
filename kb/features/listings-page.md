---
id: features.listings-page
title: "Feature: wholesale lots page"
audience: internal
module: wholesale
owner: sales-team
status: current
updated: 2026-12-01
related: [domain.wholesale-listings, standards.security]
---

# Feature: wholesale lots page

**What it does.** Business buyers browse open lots, filter them by brand and grade, and download the filtered lots as
a CSV file (`open-lots.csv`) with the **Download CSV** link next to **Apply**.

| Item           | Location                                                                                                                |
| -------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Page           | `src/app/listings/page.tsx` (filters are a GET form, so URLs are shareable: `/listings?brand=Apple&grade=A`)            |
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

Test ids: `listing-row`, `new-badge`. The table has a visually hidden caption for screen readers.

**"New" badge.** A row shows a **New** badge next to the device name when the lot was listed within the last 48 hours,
inclusive (rule in `domain.wholesale-listings`). The badge is text with a visible border in the brand colour, so it is
not conveyed by colour alone and is read by screen readers as "New". It does not affect filters or ordering. The seed
data (`src/db/seed.ts`) lists lots at different ages, relative to seeding time, plus a sold and a withdrawn lot that are
never shown.
