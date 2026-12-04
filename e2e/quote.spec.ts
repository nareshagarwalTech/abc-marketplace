import type { Page } from "@playwright/test";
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

  test.describe("promo code ABCFRIDAY", () => {
    // Seed: iPhone 14 128GB base $290, grade B = 80% = $232.00; 5% bonus = $11.60; total $243.60.
    async function chooseIphone14GradeB(page: Page) {
      await page.goto("/quote");
      await page.getByLabel("Device").selectOption({ label: "Apple iPhone 14 128GB" });
      await page.getByText("Grade B").click();
    }

    test("AC1: typing ABCFRIDAY updates Your price with the bonus", async ({ page }) => {
      await chooseIphone14GradeB(page);
      await expect(page.getByTestId("live-price")).toContainText("$232");
      await page.getByLabel("Promo code").fill("ABCFRIDAY");
      await expect(page.getByTestId("live-price")).toContainText("$243.60");
      await expect(page.getByTestId("live-bonus")).toHaveText("Includes ABCFRIDAY bonus: +$11.60");
      await page.getByLabel("Promo code").fill("");
      await expect(page.getByTestId("live-price")).not.toContainText("$243.60");
      await expectAccessible(page);
    });

    test("AC3: the quote page shows the code, the bonus and the total", async ({ page }) => {
      await chooseIphone14GradeB(page);
      await page.getByLabel("Promo code").fill("abcfriday");
      await page.getByRole("button", { name: "Get my price" }).click();

      await expect(page).toHaveURL(/\/quote\/[0-9a-f-]{36}$/);
      await expect(page.getByTestId("quote-price")).toHaveText("$243.60");
      await expect(page.getByTestId("quote-promo-code")).toHaveText("ABCFRIDAY");
      await expect(page.getByTestId("quote-bonus")).toHaveText("+$11.60");
      await expectAccessible(page);
    });

    test("AC4: the accept step shows the code and bonus next to the price", async ({ page }) => {
      await chooseIphone14GradeB(page);
      await page.getByLabel("Promo code").fill("ABCFRIDAY");
      await page.getByRole("button", { name: "Get my price" }).click();

      await expect(page.getByRole("heading", { name: "Accept this price" })).toBeVisible();
      await expect(page.getByTestId("accept-price")).toContainText("$243.60");
      await expect(page.getByTestId("accept-promo")).toContainText("$11.60 bonus with code ABCFRIDAY");
      await expectAccessible(page);
    });

    test("an empty code gives the normal price with no promo lines", async ({ page }) => {
      await chooseIphone14GradeB(page);
      await page.getByRole("button", { name: "Get my price" }).click();
      await expect(page.getByTestId("quote-price")).toHaveText("$232.00");
      await expect(page.getByTestId("quote-promo")).toHaveCount(0);
    });

    test("AC5/AC8: an unrecognised code shows an error by the field, keeps the value and creates no quote", async ({
      page,
    }) => {
      await chooseIphone14GradeB(page);
      const field = page.getByLabel("Promo code");
      await field.fill("SAVE10");
      await page.getByRole("button", { name: "Get my price" }).click();

      const error = page.locator("form").getByRole("alert");
      await expect(error).toHaveText("That promo code isn't recognised.");
      await expect(page).toHaveURL(/\/quote$/);
      await expect(field).toHaveValue("SAVE10");
      await expect(field).toHaveAttribute("aria-invalid", "true");
      // The error is announced and tied to the field.
      const errorId = await error.getAttribute("id");
      expect(errorId).toBeTruthy();
      await expect(field).toHaveAttribute("aria-describedby", new RegExp(`\\b${errorId}\\b`));
      await expectAccessible(page);
    });

    test("AC8: the field has a visible label and the bonus line is tied to it", async ({ page }) => {
      await chooseIphone14GradeB(page);
      const field = page.getByRole("textbox", { name: "Promo code (optional)" });
      await expect(field).toBeVisible();
      await field.fill("ABCFRIDAY");
      const bonusId = await page.getByTestId("live-bonus").getAttribute("id");
      expect(bonusId).toBeTruthy();
      await expect(field).toHaveAttribute("aria-describedby", new RegExp(`\\b${bonusId}\\b`));
      await expect(page.getByTestId("live-price")).toHaveAttribute("aria-live", "polite");
    });

    // AC6 (recycle-only) has no e2e test: no seeded device falls below the $5 minimum, and the e2e database is
    // shared, so changing prices here would affect other specs. It is covered in pricing.test.ts and server.test.ts.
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
