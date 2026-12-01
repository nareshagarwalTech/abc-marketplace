---
name: write-e2e-test
description: Write a Playwright end-to-end test for this app with accessibility checks, following the repo's fixtures and locator conventions. Use when a change is visible in the browser.
---

# Write an e2e test

```ts
import { expect, expectAccessible, signInAsAdmin, test } from "./fixtures";

test.describe("<Feature>", () => {
  test("AC1: <behaviour>", async ({ page }) => {
    await page.goto("/route");
    await expect(page.getByRole("heading", { name: "<Heading>" })).toBeVisible(); // wait for streamed content
    await expectAccessible(page);
    // act
    await page.getByLabel("<Label>").fill("...");
    await page.getByRole("button", { name: "<Name>" }).click();
    // assert observable outcome
    await expect(page.getByTestId("<value-id>")).toHaveText("...");
  });
});
```

Rules:

- One file per feature in `e2e/`. Test names start with the AC number.
- Locators: `getByRole` / `getByLabel` / `getByText`; `getByTestId` only for values.
- Wait for streamed content (a visible element) before `expectAccessible`.
- Scope alerts to the form: `page.locator("form").getByRole("alert")` (Next.js adds its own `role=alert`).
- Admin flows: `await signInAsAdmin(page)` (dev passcode in fixtures; never hard-code another).
- Each test starts from seed data (`src/db/seed.ts`). Tests in one run share a database, so do not depend on
  state another test changes; use different devices/grades if you mutate pricing.
- Downloads: `const download = await Promise.all([page.waitForEvent("download"), button.click()])` and read
  `await download[0].path()`.
- Run: `npm run build && npx playwright test e2e/<file>`.
