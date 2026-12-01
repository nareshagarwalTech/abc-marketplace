import { expect, expectAccessible, signInAsAdmin, test } from "./fixtures";

test.describe("Pricing admin", () => {
  test("is not reachable without signing in", async ({ page }) => {
    await page.goto("/admin/pricing");
    await expect(page).toHaveURL(/\/admin\/login$/);
  });

  test("rejects a wrong passcode", async ({ page }) => {
    await page.goto("/admin/login");
    await page.getByLabel("Passcode").fill("wrong-passcode");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.locator("form").getByRole("alert")).toHaveText("That passcode is not correct.");
  });

  test("admin changes a grade multiplier and new quotes use it", async ({ page }) => {
    await signInAsAdmin(page);
    await expect(page.getByLabel(/Grade D/)).toBeVisible();
    await expectAccessible(page);

    await page.getByLabel(/Grade D/).fill("10");
    await page
      .getByLabel(/Grade D/)
      .locator("xpath=ancestor::form")
      .getByRole("button", { name: "Save" })
      .click();
    await expect(page.getByRole("status").first()).toHaveText("Saved");

    await page.goto("/quote");
    await page.getByLabel("Device").selectOption({ label: "Apple iPhone 15 256GB" });
    await page.getByText("Grade D").click();
    await page.getByRole("button", { name: "Get my price" }).click();
    // Seed: iPhone 15 256GB base $460, grade D now 10%.
    await expect(page.getByTestId("quote-price")).toHaveText("$46.00");
  });

  test("blocks a fat-finger base price", async ({ page }) => {
    await signInAsAdmin(page);
    const row = page.getByTestId("base-price-row").first();
    await row.getByRole("spinbutton").fill("99999");
    await row.getByRole("button", { name: "Save" }).click();
    await expect(row.getByRole("alert")).toContainText("can't exceed");
  });
});
