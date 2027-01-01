import { readFileSync } from "node:fs";
import type { Page } from "@playwright/test";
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

  test("AC1: Grade column shows the letter and its label", async ({ page }) => {
    await page.goto("/listings?grade=C");
    const rows = page.getByTestId("listing-row");
    await expect(rows.first()).toBeVisible();
    for (const row of await rows.all()) {
      await expect(row).toContainText("C – Heavy wear");
    }
  });

  test("AC3: wholesale page with grade labels passes the accessibility check", async ({ page }) => {
    await page.goto("/listings");
    await expect(page.getByRole("cell", { name: "A – Like new" }).first()).toBeVisible();
    await expectAccessible(page);
  });

  test("ignores invalid filter values", async ({ page }) => {
    await page.goto("/listings?grade=Z");
    await expect(page.getByTestId("listing-row").first()).toBeVisible();
  });

  // Seed ages (src/db/seed.ts), relative to server start: iPhone 13 128GB A 2h (B 120h), iPhone 15 128GB A 40h,
  // iPhone 14 128GB A 240h (C 120h), Galaxy S23 128GB A 72h. Sold/withdrawn lots are 1-3h old but never shown.
  test("AC1/AC2/AC6: 'New' badge shows only on lots listed in the last 48 hours and is readable text", async ({
    page,
  }) => {
    await page.goto("/listings");
    const rows = page.getByTestId("listing-row");
    await expect(rows.first()).toBeVisible();

    const badge = (text: string) => rows.filter({ hasText: text }).getByText("New", { exact: true });
    await expect(badge("iPhone 13 128GB")).toHaveCount(1); // 2h ago (the grade B lot is older, so only one badge)
    await expect(badge("iPhone 15 128GB")).toHaveCount(1); // 40h ago
    await expect(badge("Galaxy S23 128GB")).toHaveCount(0); // 72h ago
    await expect(badge("iPhone 14 128GB")).toHaveCount(0); // 240h and 120h ago
    await expectAccessible(page);
  });

  test("AC4/AC5: badge is still correct after filtering and sold/withdrawn lots never appear", async ({ page }) => {
    await page.goto("/listings?brand=Apple&grade=A");
    const rows = page.getByTestId("listing-row");
    // Open Apple grade A lots only; the recent sold iPhone 14 256GB lot is not shown. The demo business data
    // (src/db/demo-data.ts) adds more Apple lots on other models, so check the base seed's three lots, not a total.
    await expect(rows.first()).toBeVisible();
    for (const grade of await rows.locator("td:nth-child(2)").allTextContents()) expect(grade.trim()).toMatch(/^A\b/);
    await expect(page.getByText("iPhone 14 256GB")).toHaveCount(0);

    const labels = (await rows.locator("td:first-child").allTextContents()).map((t) => t.replace(/New$/, "").trim());
    const at = (label: string) => labels.indexOf(label);
    // brand, model, unit price ordering unchanged
    expect(at("Apple iPhone 13 128GB")).toBeGreaterThanOrEqual(0);
    expect(at("Apple iPhone 13 128GB")).toBeLessThan(at("Apple iPhone 14 128GB"));
    expect(at("Apple iPhone 14 128GB")).toBeLessThan(at("Apple iPhone 15 128GB"));

    const seedRow = (label: string) => rows.nth(at(label));
    await expect(seedRow("Apple iPhone 13 128GB").getByTestId("new-badge")).toHaveText("New");
    await expect(seedRow("Apple iPhone 14 128GB").getByTestId("new-badge")).toHaveCount(0);
    await expect(seedRow("Apple iPhone 15 128GB").getByTestId("new-badge")).toHaveText("New");
    await expectAccessible(page);
  });

  async function downloadCsv(page: Page): Promise<{ filename: string; lines: string[] }> {
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("link", { name: "Download CSV" }).click(),
    ]);
    const path = await download.path();
    return { filename: download.suggestedFilename(), lines: readFileSync(path, "utf8").trimEnd().split("\r\n") };
  }

  test("AC1: Download CSV saves open-lots.csv with the agreed columns", async ({ page }) => {
    await page.goto("/listings");
    await expect(page.getByTestId("listing-row").first()).toBeVisible();
    const total = await page.getByTestId("listing-row").count();

    const { filename, lines } = await downloadCsv(page);
    expect(filename).toBe("open-lots.csv");
    expect(lines[0]).toBe("Brand,Model,Storage (GB),Grade,Quantity,Unit price (USD)");
    expect(lines).toHaveLength(total + 1);
  });

  test("AC2: the download contains only the lots matching the filters on screen", async ({ page }) => {
    await page.goto("/listings?brand=Samsung&grade=B");
    await expect(page.getByTestId("listing-row")).toHaveCount(1);

    const { lines } = await downloadCsv(page);
    // Seed: the only Samsung grade B lot is Galaxy S22 128GB, 80 units at 15900 cents.
    expect(lines.slice(1)).toEqual(["Samsung,Galaxy S22,128,B,80,159.00"]);
  });

  test("AC4: the download has only the header row when no lot matches", async ({ page }) => {
    await page.goto("/listings?brand=Google&grade=D");
    await expect(page.getByText("No open lots match these filters.")).toBeVisible();

    const { lines } = await downloadCsv(page);
    expect(lines).toEqual(["Brand,Model,Storage (GB),Grade,Quantity,Unit price (USD)"]);
  });

  test("BUG ABC-502: Download CSV is visible and styled like the other secondary buttons", async ({ page }) => {
    const computedColours = (locator: ReturnType<Page["locator"]>) =>
      locator.evaluate((el) => {
        const style = getComputedStyle(el);
        return { text: style.color, background: style.backgroundColor };
      });

    // The home page "Browse wholesale lots" link is a plain secondary button: the reference look.
    await page.goto("/");
    const reference = await computedColours(page.locator("a.sui-btn-outline").first());

    await page.goto("/listings");
    await expect(page.getByTestId("listing-row").first()).toBeVisible();
    const actual = await computedColours(page.getByRole("link", { name: "Download CSV" }));

    // White text on a white background made the link look like an empty box.
    expect(actual.text).not.toBe(actual.background);
    expect(actual).toEqual(reference);
  });

  test("AC5: Download CSV is reachable with the keyboard and the page is accessible", async ({ page }) => {
    await page.goto("/listings");
    await expect(page.getByTestId("listing-row").first()).toBeVisible();
    await expectAccessible(page);

    const link = page.getByRole("link", { name: "Download CSV" });
    await link.focus();
    await expect(link).toBeFocused();
    const downloadPromise = page.waitForEvent("download");
    await page.keyboard.press("Enter");
    expect((await downloadPromise).suggestedFilename()).toBe("open-lots.csv");
  });

  // Seed: exactly one open Samsung grade B lot (demo data never adds one) and no Google grade D lot. The demo business
  // data adds more Apple lots, so AC1 checks the count against the rows shown rather than a fixed number.
  test("AC1: shows how many open lots match above the table", async ({ page }) => {
    await page.goto("/listings?brand=Apple");
    const rows = page.getByTestId("listing-row");
    await expect(rows.first()).toBeVisible();
    const total = await rows.count();
    expect(total).toBeGreaterThan(1);
    await expect(page.getByTestId("lot-count")).toHaveText(`${total} open lots`);
    await expectAccessible(page);
  });

  test("AC1: uses the singular for exactly one open lot", async ({ page }) => {
    await page.goto("/listings?brand=Samsung&grade=B");
    await expect(page.getByTestId("lot-count")).toHaveText("1 open lot");
    await expect(page.getByTestId("listing-row")).toHaveCount(1);
  });

  test("AC2: hides the count and keeps the empty message when no lots match", async ({ page }) => {
    await page.goto("/listings?brand=Google&grade=D");
    await expect(page.getByText("No open lots match these filters.")).toBeVisible();
    await expect(page.getByTestId("lot-count")).toHaveCount(0);
    await expectAccessible(page);
  });

  // Screen readers announce text changes inside a live region that is already on the page, not a region that
  // appears with its text. So Apply must update the same status element in place (no full page reload).
  test("AC3: the count is announced: the same status region updates in place when filters change", async ({ page }) => {
    await page.goto("/listings");
    const status = page.locator("main").getByRole("status");
    await expect(status.getByTestId("lot-count")).toBeVisible();
    // Mark the live region's DOM node: a full page reload would discard the marker.
    await status.evaluate((node) => node.setAttribute("data-same-node", "yes"));

    await page.getByLabel("Brand").selectOption("Samsung");
    await page.getByLabel("Grade").selectOption("B");
    await page.getByRole("button", { name: "Apply" }).click();

    await expect(page).toHaveURL(/brand=Samsung&grade=B/);
    await expect(status).toHaveText("1 open lot");
    await expect(status).toHaveAttribute("data-same-node", "yes");

    // Also announced when nothing matches (Google has no grade D lot).
    await page.getByLabel("Brand").selectOption("Google");
    await page.getByLabel("Grade").selectOption("D");
    await page.getByRole("button", { name: "Apply" }).click();
    await expect(status).toHaveText("No open lots match these filters.");
    await expect(status).toHaveAttribute("data-same-node", "yes");
    await expectAccessible(page);
  });

  test.describe("Clear filters", () => {
    test("AC1: no Clear filters link without filters", async ({ page }) => {
      await page.goto("/listings");
      await expect(page.getByTestId("listing-row").first()).toBeVisible();
      await expect(page.getByRole("link", { name: "Clear filters" })).toHaveCount(0);
    });

    test("AC2: Clear filters link appears right after Apply when a valid filter is on", async ({ page }) => {
      for (const url of ["/listings?brand=Apple", "/listings?grade=A"]) {
        await page.goto(url);
        const form = page.getByRole("form", { name: "Filter lots" });
        await expect(form.getByRole("link", { name: "Clear filters" })).toBeVisible();
        const order = await form.locator("button, a").evaluateAll((els) => els.map((el) => el.textContent?.trim()));
        expect(order.slice(0, 3)).toEqual(["Apply", "Clear filters", "Download CSV"]);
      }
    });

    test("AC3/AC4/AC7: clearing returns all open lots, resets dropdowns, announces the count and the CSV is unfiltered", async ({
      page,
    }) => {
      await page.goto("/listings");
      const rows = page.getByTestId("listing-row");
      await expect(rows.first()).toBeVisible();
      const total = await rows.count();
      const status = page.locator("main").getByRole("status");
      await status.evaluate((node) => node.setAttribute("data-same-node", "yes"));

      await page.getByLabel("Brand").selectOption("Samsung");
      await page.getByLabel("Grade").selectOption("B");
      await page.getByRole("button", { name: "Apply" }).click();
      await expect(page.getByTestId("lot-count")).toHaveText("1 open lot");

      await page.getByRole("link", { name: "Clear filters" }).click();
      await expect(page).toHaveURL(/\/listings$/);
      await expect(page.getByLabel("Brand")).toHaveValue("");
      await expect(page.getByLabel("Grade")).toHaveValue("");
      await expect(page.getByLabel("Brand").locator("option:checked")).toHaveText("All brands");
      await expect(page.getByLabel("Grade").locator("option:checked")).toHaveText("All grades");
      await expect(rows).toHaveCount(total);
      await expect(page.getByTestId("lot-count")).toHaveText(`${total} open lots`);
      await expect(status).toHaveText(`${total} open lots`);
      await expect(status).toHaveAttribute("data-same-node", "yes");
      await expect(page.getByRole("link", { name: "Clear filters" })).toHaveCount(0);

      await expect(page.getByRole("link", { name: "Download CSV" })).toHaveAttribute("href", "/api/listings/csv");
      const { lines } = await downloadCsv(page);
      expect(lines).toHaveLength(total + 1);
    });

    test("BUG GH-48: Clear filters resets a brand picked but not applied", async ({ page }) => {
      await page.goto("/listings?grade=A");
      await expect(page.getByTestId("listing-row").first()).toBeVisible();
      await page.getByLabel("Brand").selectOption("Samsung");
      await page.getByRole("link", { name: "Clear filters" }).click();
      await expect(page).toHaveURL(/\/listings$/);
      await expect(page.getByLabel("Brand").locator("option:checked")).toHaveText("All brands");
      await expect(page.getByLabel("Grade").locator("option:checked")).toHaveText("All grades");
    });

    test("AC5: an invalid filter value shows no Clear filters link", async ({ page }) => {
      await page.goto("/listings?grade=Z");
      await expect(page.getByTestId("listing-row").first()).toBeVisible();
      await expect(page.getByRole("link", { name: "Clear filters" })).toHaveCount(0);
    });

    test("AC6: Clear filters is next in tab order after Apply, is a link and the page is accessible", async ({
      page,
    }) => {
      await page.goto("/listings?brand=Apple");
      await expect(page.getByTestId("listing-row").first()).toBeVisible();
      await expectAccessible(page);
      await page.getByRole("button", { name: "Apply" }).focus();
      await page.keyboard.press("Tab");
      const link = page.getByRole("link", { name: "Clear filters" });
      await expect(link).toBeFocused();
      await expect(link).toHaveAttribute("data-testid", "clear-filters");
      expect(await link.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe("none");
      await expect(link).toHaveClass(/sui-btn-outline/);
      await expect(link).not.toHaveClass(/(^|\s)btn(\s|$)/);
    });
  });
});
