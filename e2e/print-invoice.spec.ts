import type { Page } from "@playwright/test";
import { expect, expectAccessible, test } from "./fixtures";

// Seed: iPhone 14 128GB base $290, grade B = 80% = $232.00; ABCFRIDAY 5% bonus = $11.60; total $243.60.
async function createQuote(page: Page, promo: string) {
  await page.goto("/quote");
  await page.getByLabel("Device").selectOption({ label: "Apple iPhone 14 128GB" });
  await page.getByText("Grade B").click();
  if (promo) await page.getByLabel("Promo code").fill(promo);
  await page.getByRole("button", { name: "Get my price" }).click();
  await expect(page).toHaveURL(/\/quote\/[0-9a-f-]{36}$/);
}

async function accept(page: Page) {
  await page.getByLabel("Email").fill(`print-${Date.now()}-${Math.random().toString(36).slice(2)}@example.com`);
  await page.getByRole("button", { name: "Accept and send my device" }).click();
  await expect(page.getByTestId("accepted-card")).toBeVisible();
}

test.describe("Print invoice", () => {
  test("AC1/AC2: accepted quote shows the button; click calls window.print once and changes nothing", async ({
    page,
  }) => {
    await page.addInitScript(() => {
      (window as unknown as { printCalls: number }).printCalls = 0;
      window.print = () => {
        (window as unknown as { printCalls: number }).printCalls += 1;
      };
    });
    await createQuote(page, "ABCFRIDAY");
    await accept(page);
    const button = page.getByTestId("accepted-card").getByRole("button", { name: "Print invoice" });
    await expect(button).toBeVisible();
    await button.click();
    expect(await page.evaluate(() => (window as unknown as { printCalls: number }).printCalls)).toBe(1);
    await expect(page.getByTestId("quote-price")).toHaveText("$243.60");
    await expect(page.getByText("Accepted", { exact: true })).toBeVisible();
  });

  test("AC3/AC4/AC5: print view shows the invoice with promo lines and hides the page chrome", async ({ page }) => {
    await createQuote(page, "ABCFRIDAY");
    await accept(page);
    const reference = ((await page.getByTestId("quote-reference").textContent()) ?? "")
      .replace("Quote reference:", "")
      .trim();
    await page.emulateMedia({ media: "print" });

    await expect(page.getByTestId("invoice-reference")).toHaveText(reference);
    await expect(page.getByTestId("invoice-device")).toHaveText("Apple iPhone 14 128GB");
    await expect(page.getByTestId("invoice-grade")).toContainText("B");
    await expect(page.getByTestId("invoice-accepted")).not.toHaveText("");
    await expect(page.getByTestId("invoice-base")).toHaveText("$232.00");
    await expect(page.getByTestId("invoice-promo-code")).toHaveText("ABCFRIDAY");
    await expect(page.getByTestId("invoice-bonus")).toHaveText("+$11.60");
    await expect(page.getByTestId("invoice-total")).toHaveText("$243.60");

    await expect(page.getByRole("banner")).toBeHidden();
    await expect(page.getByTestId("promo-banner")).toBeHidden();
    await expect(page.getByRole("button", { name: "Print invoice" })).toBeHidden();
    await expect(page.getByRole("button", { name: /feedback/i })).toBeHidden();
    await expect(page.getByTestId("accepted-card")).toBeHidden();

    await page.emulateMedia({ media: "screen" });
    await expect(page.getByTestId("invoice")).toBeHidden();
  });

  test("AC4: no promo lines without a promo code", async ({ page }) => {
    await createQuote(page, "");
    await accept(page);
    await page.emulateMedia({ media: "print" });
    await expect(page.getByTestId("invoice-total")).toHaveText("$232.00");
    await expect(page.getByTestId("invoice-promo-code")).toHaveCount(0);
    await expect(page.getByTestId("invoice-bonus")).toHaveCount(0);
    await expect(page.getByTestId("invoice-base")).toHaveCount(0);
  });

  test("AC6: no button on a non-accepted quote or an unknown id", async ({ page }) => {
    await createQuote(page, "");
    await expect(page.getByRole("button", { name: "Print invoice" })).toHaveCount(0);
    await page.goto("/quote/not-a-real-id");
    await expect(page.getByRole("heading", { name: "Page not found" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Print invoice" })).toHaveCount(0);
  });

  test("AC7: button is reachable by keyboard with a visible focus outline and no axe violations", async ({ page }) => {
    await createQuote(page, "");
    await accept(page);
    const button = page.getByRole("button", { name: "Print invoice" });
    await page.getByRole("link", { name: /Track your trade-in/ }).focus();
    await page.keyboard.press("Tab");
    await expect(button).toBeFocused();
    await expect(button).toHaveCSS("outline-style", "solid");
    await expect(button).toHaveCSS("outline-width", "2px");
    await expectAccessible(page);
  });
});
