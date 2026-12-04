import { expect, expectAccessible, test } from "./fixtures";

const MESSAGE = "Black Friday: get a 5% bonus on your trade-in quote with code ABCFRIDAY";
const IN_WINDOW = new Date("2027-11-29T18:00:00Z");
const AFTER_END = new Date("2027-12-01T06:00:00Z");
const BEFORE_START = new Date("2027-11-28T05:59:59Z");

test.describe("Black Friday banner", () => {
  test("AC1, AC6: shows the message with an accessible Dismiss button inside the window", async ({ page }) => {
    await page.clock.setFixedTime(IN_WINDOW);
    // /quote rather than /: the home page's own "opacity-85" paragraph has a contrast result unrelated to the banner.
    await page.goto("/quote");
    const banner = page.getByTestId("promo-banner");
    await expect(banner).toContainText(MESSAGE);
    await expect(page.getByRole("button", { name: "Dismiss Black Friday banner" })).toBeVisible();
    await expectAccessible(page);
  });

  test("AC6: Dismiss is reachable by Tab and moves focus to the header after dismissing", async ({ page }) => {
    await page.clock.setFixedTime(IN_WINDOW);
    await page.goto("/");
    await expect(page.getByTestId("promo-banner")).toBeVisible();
    await page.keyboard.press("Tab"); // skip link
    await page.keyboard.press("Tab");
    const dismiss = page.getByRole("button", { name: "Dismiss Black Friday banner" });
    await expect(dismiss).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByTestId("promo-banner")).toHaveCount(0);
    await expect(page.locator("header a").first()).toBeFocused();
  });

  test("AC3, AC4: dismissal persists across pages in the session but not in a new session", async ({
    page,
    browser,
  }) => {
    await page.clock.setFixedTime(IN_WINDOW);
    await page.goto("/");
    await page.getByRole("button", { name: "Dismiss Black Friday banner" }).click();
    await expect(page.getByTestId("promo-banner")).toHaveCount(0);
    await page.goto("/track");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByTestId("promo-banner")).toHaveCount(0);

    const fresh = await browser.newContext();
    const page2 = await fresh.newPage();
    await page2.clock.setFixedTime(IN_WINDOW);
    await page2.goto("/");
    await expect(page2.getByTestId("promo-banner")).toBeVisible();
    await fresh.close();
  });

  test("AC2, AC7: hidden at the end instant and before the start", async ({ page }) => {
    await page.clock.setFixedTime(AFTER_END);
    await page.goto("/");
    await expect(page.getByRole("link", { name: "Get a quote" })).toBeVisible();
    await expect(page.getByTestId("promo-banner")).toHaveCount(0);

    await page.clock.setFixedTime(BEFORE_START);
    await page.goto("/quote");
    await expect(page.getByRole("link", { name: "Get a quote" })).toBeVisible();
    await expect(page.getByTestId("promo-banner")).toHaveCount(0);
  });

  test("AC5: never shown on /admin pages", async ({ page }) => {
    await page.clock.setFixedTime(IN_WINDOW);
    await page.goto("/admin/login");
    await expect(page.getByRole("button", { name: "Sign in" })).toBeVisible();
    await expect(page.getByTestId("promo-banner")).toHaveCount(0);
  });
});
