import type { Page } from "@playwright/test";
import { expect, expectAccessible, signInAsAdmin, test } from "./fixtures";

test.describe("Pricing admin", () => {
  // Tests share one in-memory database and two of them edit multipliers, so run them one at a time.
  test.describe.configure({ mode: "serial" });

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

  test("AC1/AC5/AC6: lists each grade's last-changed time in a table", async ({ page }) => {
    await signInAsAdmin(page);
    const table = page.getByRole("table", { name: /grade multipliers/i });
    await expect(table.getByRole("columnheader", { name: "Last changed" })).toBeVisible();
    for (const grade of ["A", "B", "C", "D"]) {
      const row = table.getByRole("row", { name: new RegExp(`Grade ${grade}\\b`) });
      // Central time with a zone abbreviation, e.g. "Dec 1, 2026, 3:04:05 PM CST".
      await expect(row.locator("time")).toHaveText(/\d{4}, .*M C[SD]T$/);
    }
    await expectAccessible(page);
  });

  test("AC2: saving one multiplier changes only that grade's last-changed time", async ({ page }) => {
    await signInAsAdmin(page);
    const stamp = async (grade: string) =>
      page
        .getByRole("table", { name: /grade multipliers/i })
        .getByRole("row", { name: new RegExp(`Grade ${grade}\\b`) })
        .locator("time")
        .getAttribute("datetime");
    const before = { A: await stamp("A"), B: await stamp("B"), C: await stamp("C"), D: await stamp("D") };

    // Grade C, restored to 55% at the end. (quote.spec.ts relies on grade B staying at 80%.)
    await page.getByLabel(/Grade C/).fill("60");
    await page
      .getByLabel(/Grade C/)
      .locator("xpath=ancestor::form")
      .getByRole("button", { name: "Save" })
      .click();
    await expect(page.getByRole("status").first()).toHaveText("Saved");

    await page.reload();
    const afterC = await stamp("C");
    expect(afterC).not.toBe(before.C);
    expect(new Date(afterC ?? 0).getTime()).toBeGreaterThan(new Date(before.C ?? 0).getTime());
    expect(await stamp("A")).toBe(before.A);
    expect(await stamp("B")).toBe(before.B);
    expect(await stamp("D")).toBe(before.D);

    // Put grade C back to the default 55%: journeys.spec.ts regrades a device to C and checks the paid price.
    await page.getByLabel(/Grade C/).fill("55");
    await page
      .getByLabel(/Grade C/)
      .locator("xpath=ancestor::form")
      .getByRole("button", { name: "Save" })
      .click();
    await expect(page.getByRole("status").first()).toHaveText("Saved");
  });
});

// The e2e server shares one in-memory database across parallel tests, so each test below uses its own device
// at its seed price (see src/db/seed.ts) and no other spec reads these devices' prices.
test.describe("Pricing admin: confirm large base price changes", () => {
  function priceRow(page: Page, device: string) {
    return page.getByTestId("base-price-row").filter({ hasText: device });
  }

  test("AC1/AC3: a -90% change asks for confirmation; cancelling keeps the price and the entered value", async ({
    page,
  }) => {
    await signInAsAdmin(page);
    const row = priceRow(page, "Pixel 7 128GB"); // seed $130
    const input = row.getByRole("spinbutton");
    await input.fill("13");
    await row.getByRole("button", { name: "Save" }).click();

    const dialog = row.getByRole("alertdialog", { name: "Confirm large price change" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByTestId("price-confirm-old")).toHaveText("$130.00");
    await expect(dialog.getByTestId("price-confirm-new")).toHaveText("$13.00");
    await expect(dialog.getByTestId("price-confirm-percent")).toHaveText("-90%");
    await expectAccessible(page);

    await dialog.getByRole("button", { name: "Cancel" }).click();
    await expect(dialog).toBeHidden();
    await expect(input).toHaveValue("13");
    await expect(input).toBeFocused();

    // Not saved: after a reload the stored price is still $130.
    await page.reload();
    await expect(priceRow(page, "Pixel 7 128GB").getByRole("spinbutton")).toHaveValue("130");
  });

  test("AC2: confirming saves the new price and new quotes use it", async ({ page }) => {
    await signInAsAdmin(page);
    const row = priceRow(page, "Pixel 8 128GB"); // seed $220
    await row.getByRole("spinbutton").fill("22");
    await row.getByRole("button", { name: "Save" }).click();
    await row.getByRole("button", { name: "Confirm price change" }).click();
    await expect(row.getByRole("status")).toHaveText("Saved");
    await expect(row.getByRole("alertdialog")).toBeHidden();

    await page.goto("/quote");
    await page.getByLabel("Device").selectOption({ label: "Google Pixel 8 128GB" });
    await page.getByText("Grade A").click();
    await page.getByRole("button", { name: "Get my price" }).click();
    // New base $22 x grade A 100% = $22.00
    await expect(page.getByTestId("quote-price")).toHaveText("$22.00");
  });

  test("AC4/AC5: exactly +25% saves without a prompt, slightly more asks", async ({ page }) => {
    await signInAsAdmin(page);
    const row = priceRow(page, "Galaxy S23 128GB"); // seed $240
    const input = row.getByRole("spinbutton");
    await input.fill("300"); // 240 x 1.25 = 300, exactly +25%
    await row.getByRole("button", { name: "Save" }).click();
    await expect(row.getByRole("status")).toHaveText("Saved");
    await expect(row.getByRole("alertdialog")).toHaveCount(0);

    await input.fill("376"); // 300 x 1.25 = 375, so $376 is just over
    await row.getByRole("button", { name: "Save" }).click();
    await expect(row.getByRole("alertdialog")).toBeVisible();
    await expect(row.getByTestId("price-confirm-percent")).toHaveText("+25.3%");
  });

  test("AC7: focus moves to the dialog; Tab reaches Confirm and Cancel; Enter confirms", async ({ page }) => {
    await signInAsAdmin(page);
    const row = priceRow(page, "Pixel 8 256GB"); // seed $250
    await row.getByRole("spinbutton").fill("25");
    await row.getByRole("button", { name: "Save" }).click();

    const dialog = row.getByRole("alertdialog", { name: "Confirm large price change" });
    await expect(dialog).toBeFocused();
    await expect(dialog).toContainText("from $250.00 to $25.00 (-90%)");

    await page.keyboard.press("Tab");
    await expect(row.getByRole("button", { name: "Confirm price change" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(row.getByRole("button", { name: "Cancel" })).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Enter");
    await expect(row.getByRole("status")).toHaveText("Saved");
    await expect(dialog).toBeHidden();
  });

  test("AC7: Escape cancels the confirmation and keeps the entered value", async ({ page }) => {
    await signInAsAdmin(page);
    const row = priceRow(page, "Galaxy S23 256GB"); // seed $270
    const input = row.getByRole("spinbutton");
    await input.fill("27");
    await row.getByRole("button", { name: "Save" }).click();
    const dialog = row.getByRole("alertdialog");
    await expect(dialog).toBeFocused();

    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(input).toHaveValue("27");
    await expect(input).toBeFocused();
  });

  test("BUG GH-20: the confirmation names the device being changed, with old price, new price and percentage", async ({
    page,
  }) => {
    await signInAsAdmin(page);
    const row = priceRow(page, "Apple iPhone 13 256GB"); // seed $240
    await row.getByRole("spinbutton").fill("24");
    await row.getByRole("button", { name: "Save" }).click();

    const dialog = row.getByRole("alertdialog", { name: "Confirm large price change" });
    await expect(dialog).toContainText("base price of Apple iPhone 13 256GB from $240.00 to $24.00 (-90%)");
    await expectAccessible(page);
  });

  test("AC8: an over-cap price shows the existing error and no confirmation", async ({ page }) => {
    await signInAsAdmin(page);
    const row = priceRow(page, "iPhone 13 128GB"); // seed $210
    await row.getByRole("spinbutton").fill("2001");
    await row.getByRole("button", { name: "Save" }).click();
    await expect(row.getByRole("alert")).toContainText("can't exceed $2000");
    await expect(row.getByRole("alertdialog")).toHaveCount(0);
  });
});
