---
id: features.listings-page
title: "Feature: wholesale lots page"
audience: internal
module: wholesale
owner: sales-team
status: current
updated: 2026-12-01
related: [domain.wholesale-listings]
---

# Feature: wholesale lots page

**What it does.** Business buyers browse open lots and filter them by brand and grade.

| Item           | Location                                                                                                     |
| -------------- | ------------------------------------------------------------------------------------------------------------ |
| Page           | `src/app/listings/page.tsx` (filters are a GET form, so URLs are shareable: `/listings?brand=Apple&grade=A`) |
| Business logic | `src/server/listings.ts` (`searchOpenListings`, `listBrands`, `listingFilters`, `isNewListing`)              |
| Data           | `listings` joined to `devices`                                                                               |
| Unit tests     | `src/server/server.test.ts`                                                                                  |
| Enquiry page   | `src/app/listings/[id]/enquire/page.tsx`, form `enquiry-form.tsx`, action `src/app/listings/actions.ts`      |
| Enquiry logic  | `src/server/enquiries.ts` (`createEnquiry`, `getOpenLot`)                                                    |
| E2E tests      | `e2e/listings.spec.ts`, `e2e/journeys.spec.ts`                                                               |

Test ids: `listing-row`, `new-badge`. The table has a visually hidden caption for screen readers.

**"New" badge.** A row shows a **New** badge next to the device name when the lot was listed within the last 48 hours,
inclusive (rule in `domain.wholesale-listings`). The badge is text with a visible border in the brand colour, so it is
not conveyed by colour alone and is read by screen readers as "New". It does not affect filters or ordering. The seed
data (`src/db/seed.ts`) lists lots at different ages, relative to seeding time, plus a sold and a withdrawn lot that are
never shown.
