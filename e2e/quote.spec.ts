import { expect, expectAccessible, test } from "./fixtures";

test.describe("Trade-in quote", () => {
  test("customer gets a priced quote valid for 14 days", async ({ page }) => {
    await page.goto("/quote");
    await expect(page.getByLabel("Device")).toBeVisible();
    await expectAccessible(page);

    await page.getByLabel("Device").selectOption({ label: "Apple iPhone 14 128GB" });
    await page.getByText("Grade B").click();
    await page.getByRole("button", { name: "Get my price" }).click();

    await expect(page).toHaveURL(/\/quote\/[0-9a-f-]{36}$/);
    // Seed: iPhone 14 128GB base $290, grade B = 80%.
    await expect(page.getByTestId("quote-price")).toHaveText("$232.00");
    await expect(page.getByTestId("quote-expiry")).toContainText("14 days left");
    await expectAccessible(page);
  });

  test("asks for missing input instead of failing", async ({ page }) => {
    await page.goto("/quote");
    await page.getByRole("button", { name: "Get my price" }).click();
    await expect(page.locator("form").getByRole("alert")).toHaveText("Choose a device");
  });

  test("unknown quote shows not found", async ({ page }) => {
    // The page shell streams first, so the HTTP status stays 200; the content is the not-found page.
    await page.goto("/quote/00000000-0000-4000-8000-000000000000");
    await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
  });
});
