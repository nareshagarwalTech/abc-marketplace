import { expect, expectAccessible, test } from "./fixtures";
import type { Page } from "@playwright/test";

async function createQuote(page: Page) {
  await page.goto("/quote");
  await page.getByLabel("Device").selectOption({ label: "Apple iPhone 13 256GB" });
  await page.getByText("Grade B").click();
  await page.getByRole("button", { name: "Get my price" }).click();
  await expect(page.getByTestId("quote-price")).toHaveText("$192.00"); // $240 x 80%
  const text = (await page.getByTestId("quote-reference").textContent()) ?? "";
  return text.replace("Quote reference:", "").trim();
}

test.describe("Copy quote reference", () => {
  test.use({ permissions: ["clipboard-read", "clipboard-write"] });

  test("AC1/AC5: button sits directly after the reference, is next in Tab order and has a focus outline", async ({
    page,
  }) => {
    await createQuote(page);
    const button = page.getByRole("button", { name: "Copy quote reference", exact: true });
    await expect(button).toBeVisible();
    const sameRow = await page.evaluate(() => {
      const ref = document.querySelector('[data-testid="quote-reference"]');
      return ref?.nextElementSibling?.getAttribute("data-testid");
    });
    expect(sameRow).toBe("copy-quote-reference");

    // The element before the button in Tab order is the last focusable thing ahead of it (the reference is not focusable).
    await button.focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    await expect(button).toBeFocused();
    await expect(button).toHaveCSS("outline-style", "solid");
    await expect(button).toHaveCSS("outline-width", "2px");
    await expectAccessible(page);
  });

  test("AC2/AC3: click copies the exact reference; Copied shows then disappears; can copy again", async ({ page }) => {
    const reference = await createQuote(page);
    const button = page.getByRole("button", { name: "Copy quote reference", exact: true });
    const status = page.getByTestId("copy-status");
    await expect(status).toHaveAttribute("role", "status");
    await expect(status).toHaveText("");

    await button.click();
    await expect(status).toHaveText("Copied", { timeout: 1000 });
    const shown = Date.now();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(reference);
    await page.waitForTimeout(1500 - (Date.now() - shown));
    await expect(status).toHaveText("Copied");
    await expect(status).toHaveText("", { timeout: 1000 });
    expect(Date.now() - shown).toBeGreaterThanOrEqual(1500);

    await button.click();
    await expect(status).toHaveText("Copied", { timeout: 1000 });
  });

  test("AC2: Enter and Space also copy", async ({ page }) => {
    const reference = await createQuote(page);
    const button = page.getByRole("button", { name: "Copy quote reference", exact: true });
    const status = page.getByTestId("copy-status");
    await button.focus();
    await page.keyboard.press("Enter");
    await expect(status).toHaveText("Copied");
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(reference);
    await expect(status).toHaveText("", { timeout: 3000 });
    await page.evaluate(() => navigator.clipboard.writeText("x"));
    await page.keyboard.press("Space");
    await expect(status).toHaveText("Copied");
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(reference);
  });

  test("AC6: pasting the copied reference into /track with the accept email shows the status", async ({ page }) => {
    const email = `copy-${Date.now()}@example.com`;
    const reference = await createQuote(page);
    await page.getByLabel("Email").fill(email);
    await page.getByRole("button", { name: "Accept and send my device" }).click();
    await expect(page.getByTestId("accepted-card")).toBeVisible();
    await page.getByRole("button", { name: "Copy quote reference", exact: true }).click();
    await expect(page.getByTestId("copy-status")).toHaveText("Copied");

    await page.goto("/track");
    const field = page.getByLabel("Quote reference");
    await field.focus();
    await page.keyboard.press("ControlOrMeta+V");
    await expect(field).toHaveValue(reference);
    await page.getByLabel("Email").fill(email);
    await page.getByRole("button", { name: "Track" }).click();
    // (The existing /track form resets its inputs after submit, so the pasted value is asserted before it.)
    await expect(page.getByTestId("tracking")).toContainText("We're waiting for your device.");
  });
});

test.describe("Copy quote reference without clipboard access", () => {
  test("AC4: no Copied text and no error; reference stays visible and selectable", async ({ page }) => {
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", {
        value: { writeText: () => Promise.reject(new DOMException("denied", "NotAllowedError")) },
        configurable: true,
      });
    });
    const reference = await createQuote(page);
    await page.getByRole("button", { name: "Copy quote reference", exact: true }).click();
    await page.waitForTimeout(500);
    await expect(page.getByTestId("copy-status")).toHaveText("");
    await expect(page.locator("form").getByRole("alert")).toHaveCount(0);
    const ref = page.getByTestId("quote-reference");
    await expect(ref).toBeVisible();
    await expect(ref).toContainText(reference);
    await ref.dblclick();
    expect(await page.evaluate(() => window.getSelection()?.toString() ?? "")).not.toBe("");
  });
});
