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

  test("the price updates live before submitting, and ?device preselects a phone", async ({ page }) => {
    await page.goto("/quote");
    await page.getByLabel("Device").selectOption({ label: "Apple iPhone 14 128GB" });
    await expect(page.getByTestId("live-price")).toContainText("Up to $290");
    await page.getByText("Grade B").click();
    await expect(page.getByTestId("live-price")).toContainText("$232"); // same rule as the server: $290 x 80%

    const deviceId = await page.getByLabel("Device").inputValue();
    await page.goto(`/quote?device=${deviceId}`);
    await expect(page.getByLabel("Device")).toHaveValue(deviceId);
    await expect(page.getByRole("button", { name: "Apple", pressed: true })).toBeVisible();
    await expectAccessible(page);
  });

  test("home page shows popular phones that link to a preselected quote", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Popular phones we buy" })).toBeVisible();
    const first = page.getByRole("link", { name: /^Get a price for / }).first();
    await expect(first).toContainText("Up to $");
    await first.click();
    await expect(page).toHaveURL(/\/quote\?device=\d+$/);
    // After a client-side navigation Next keeps the home page (and its hero form) hidden in the DOM, so scope to
    // the quote form's own "Your phone" step.
    await expect(page.getByRole("region", { name: "Your phone" }).getByLabel("Device")).not.toHaveValue("");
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
