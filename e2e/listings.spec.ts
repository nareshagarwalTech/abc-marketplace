import { expect, expectAccessible, test } from "./fixtures";

test.describe("Wholesale lots", () => {
  test("buyer filters lots by brand and grade", async ({ page }) => {
    await page.goto("/listings");
    await expect(page.getByTestId("listing-row").first()).toBeVisible();
    await expectAccessible(page);

    await page.getByLabel("Brand").selectOption("Samsung");
    await page.getByLabel("Grade").selectOption("B");
    await page.getByRole("button", { name: "Apply" }).click();

    await expect(page).toHaveURL(/brand=Samsung/);
    const rows = page.getByTestId("listing-row");
    await expect(rows).toHaveCount(1);
    await expect(rows.first()).toContainText("Samsung Galaxy S22 128GB");
  });

  test("ignores invalid filter values", async ({ page }) => {
    await page.goto("/listings?grade=Z");
    await expect(page.getByTestId("listing-row").first()).toBeVisible();
  });
});
