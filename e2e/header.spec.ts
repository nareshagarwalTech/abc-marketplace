import { expect, expectAccessible, test } from "./fixtures";

// The customer header's links, their order and keyboard focus. kb/features/home-page.md refers to this test.
test("header links are in a fixed order, reachable by keyboard with a visible focus style", async ({ page }) => {
  await page.goto("/quote");
  // Tab order: skip link, logo, Get a quote, Track my trade-in, Wholesale, Staff portal, then the page content.
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
  for (const name of ["ABC Co", "Get a quote", "Track my trade-in", "Wholesale", "Staff portal"]) {
    await page.keyboard.press("Tab");
    const link = page.getByRole("banner").getByRole("link", { name, exact: true });
    await expect(link).toBeFocused();
    expect(parseFloat(await link.evaluate((el) => getComputedStyle(el).outlineWidth))).toBeGreaterThan(0);
  }
  // Customers send feedback instead of chatting: there is no Help/chat link.
  await expect(page.getByRole("link", { name: /^Help/ })).toHaveCount(0);
  await expectAccessible(page);
});
