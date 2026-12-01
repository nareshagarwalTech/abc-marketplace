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
| Business logic | `src/server/listings.ts` (`searchOpenListings`, `listBrands`, `listingFilters`)                              |
| Data           | `listings` joined to `devices`                                                                               |
| Unit tests     | `src/server/server.test.ts`                                                                                  |
| E2E tests      | `e2e/listings.spec.ts`                                                                                       |

Test id: `listing-row`. The table has a visually hidden caption for screen readers.
