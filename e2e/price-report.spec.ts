import type { Page } from "@playwright/test";
import { expect, expectAccessible, signInAsAdmin, test } from "./fixtures";

// The e2e server shares one in-memory database across parallel tests. Only the grade D multiplier is changed by
// another spec (admin.spec.ts), so rows asserted here use grades A to C, and the AC4 test edits Galaxy S22 128GB,
// whose price no other spec reads.
function reportRow(page: Page, device: string) {
  return page.getByTestId("price-report-row").filter({ hasText: device });
}

test.describe("Price report", () => {
  test("AC5: redirects to the admin sign-in and shows no pricing data when not signed in", async ({ page }) => {
    await page.goto("/admin/pricing/report");
    await expect(page).toHaveURL(/\/admin\/login$/);
    await expect(page.getByTestId("price-report")).toHaveCount(0);
    await expect(page.getByText("$290.00")).toHaveCount(0);
  });

  test("AC1/AC2/AC6: shows a captioned table with the price for each grade, and no export or edit controls", async ({
    page,
  }) => {
    await signInAsAdmin(page);
    await page.getByRole("link", { name: "Price report" }).click();
    await expect(page).toHaveURL(/\/admin\/pricing\/report$/);

    const table = page.getByRole("table", { name: /Base price and price offered per grade/ });
    await expect(table).toBeVisible();
    for (const name of ["Brand", "Model", "Storage", "Base price", /Grade A/, /Grade B/, /Grade C/, /Grade D/]) {
      await expect(table.getByRole("columnheader", { name })).toBeVisible();
    }
    // One row per active device: the 12 base seed devices plus the demo business devices (src/db/demo-data.ts).
    await expect(page.getByTestId("price-report-row").first()).toBeVisible();
    expect(await page.getByTestId("price-report-row").count()).toBeGreaterThan(12);

    // Seed: iPhone 14 128GB base $290, multipliers A 100%, B 80%, C 55%.
    // 290 x 80% = 232; 290 x 55% = 159.50 rounded down to 159.
    const cells = reportRow(page, "iPhone 14").filter({ hasText: "128GB" }).getByRole("cell");
    await expect(cells.nth(0)).toHaveText("Apple");
    await expect(cells.nth(1)).toHaveText("128GB");
    await expect(cells.nth(2)).toHaveText("$290.00");
    await expect(cells.nth(3)).toHaveText("$290.00");
    await expect(cells.nth(4)).toHaveText("$232.00");
    await expect(cells.nth(5)).toHaveText("$159.00");

    // No export, save or edit controls. The staff portal header's "Sign out" is the only button on the page.
    await expect(page.getByRole("button").filter({ hasNotText: "Sign out" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: /export|download|edit/i })).toHaveCount(0);
    await expect(page.getByRole("spinbutton")).toHaveCount(0);
    await expectAccessible(page);
  });

  test("AC3/AC4: a changed base price shows on reload, and a price below $5 shows 'Recycle only'", async ({ page }) => {
    await signInAsAdmin(page);
    const row = page.getByTestId("base-price-row").filter({ hasText: "Galaxy S22 128GB" }); // seed $160
    await row.getByRole("spinbutton").fill("20");
    await row.getByRole("button", { name: "Save" }).click();
    await row.getByRole("button", { name: "Confirm price change" }).click();
    await expect(row.getByRole("status")).toHaveText("Saved");

    await page.goto("/admin/pricing/report");
    const cells = reportRow(page, "Galaxy S22").getByRole("cell");
    await expect(cells.nth(2)).toHaveText("$20.00");
    await expect(cells.nth(3)).toHaveText("$20.00"); // A: 20 x 100%
    await expect(cells.nth(6)).toHaveText("Recycle only"); // D: 20 x 20% = $4 (or less) is below $5
    await expectAccessible(page);
  });
});
