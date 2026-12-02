import { expect, expectAccessible, signInAsAdmin, test } from "./fixtures";

// The default e2e server (port 3200) sets HELP_CHAT_URL; a second server (port 3201) leaves it unset.
// See playwright.config.ts. Both use the same seeded in-memory database setup.
const HELP_URL = "https://help.example.test/chat";
const UNSET_BASE_URL = `http://localhost:${process.env.E2E_UNSET_PORT ?? 3201}`;

// Against an external E2E_BASE_URL we do not control HELP_CHAT_URL, so these only run on the local servers.
test.skip(!!process.env.E2E_BASE_URL, "needs the local servers configured in playwright.config.ts");

test.describe("Help link (HELP_CHAT_URL set)", () => {
  test("AC1/AC2: public pages show a Help link that opens the chat in a new tab", async ({ page }) => {
    for (const path of ["/quote", "/listings", "/"]) {
      await page.goto(path);
      const help = page.getByRole("banner").getByRole("link", { name: /^Help/ });
      await expect(help).toHaveAttribute("href", HELP_URL);
      await expect(help).toHaveAttribute("target", "_blank");
      await expect(help).toHaveAttribute("rel", "noopener noreferrer");
    }
  });

  test("AC1: the Help link also shows on a quote page", async ({ page }) => {
    await page.goto("/quote");
    await page.getByLabel("Device").selectOption({ label: "Apple iPhone 14 128GB" });
    await page.getByText("Grade B").click();
    await page.getByRole("button", { name: "Get my price" }).click();
    await expect(page).toHaveURL(/\/quote\/[0-9a-f-]{36}$/);
    await expect(page.getByRole("banner").getByRole("link", { name: /^Help/ })).toHaveAttribute("href", HELP_URL);
  });

  test("AC2: activating the link opens the chat in a new tab and keeps the page open", async ({ page, context }) => {
    await context.route(HELP_URL, (route) => route.fulfill({ contentType: "text/html", body: "<h1>Chat</h1>" }));
    await page.goto("/quote");
    const popupPromise = context.waitForEvent("page");
    await page.getByRole("banner").getByRole("link", { name: /^Help/ }).click();
    const popup = await popupPromise;
    await expect(popup).toHaveURL(HELP_URL);
    await expect(page).toHaveURL(/\/quote$/);
  });

  test("AC6: accessible name says it opens in a new tab, and it is reachable by keyboard with a visible focus style", async ({
    page,
  }) => {
    await page.goto("/quote");
    const help = page.getByRole("link", { name: "Help (opens in a new tab)" });
    await expect(help).toBeVisible();

    // Tab order: skip link, logo, Get a quote, Track my trade-in, Wholesale, Staff portal, Help, then the page content.
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Skip to content" })).toBeFocused();
    for (const name of ["ABC Co", "Get a quote", "Track my trade-in", "Wholesale", "Staff portal"]) {
      await page.keyboard.press("Tab");
      await expect(page.getByRole("banner").getByRole("link", { name, exact: true })).toBeFocused();
    }
    await page.keyboard.press("Tab");
    await expect(help).toBeFocused();
    const outlineWidth = await help.evaluate((el) => getComputedStyle(el).outlineWidth);
    expect(parseFloat(outlineWidth)).toBeGreaterThan(0);
    await expectAccessible(page);
  });

  test("AC5: the Help link follows client-side navigation into and out of admin", async ({ page }) => {
    await page.goto("/quote");
    const help = page.getByRole("banner").getByRole("link", { name: /^Help/ });
    await expect(help).toBeVisible();

    await page.getByRole("banner").getByRole("link", { name: "Staff portal", exact: true }).click();
    await expect(page).toHaveURL(/\/admin\/login$/);
    await expect(help).toHaveCount(0);

    await page.getByRole("banner").getByRole("link", { name: "Get a quote" }).click();
    await expect(page).toHaveURL(/\/quote$/);
    await expect(help).toBeVisible();
  });

  test("AC5: admin sign-in and pricing pages have no Help link", async ({ page }) => {
    await page.goto("/admin/login");
    await expect(page.getByRole("heading", { name: "Staff portal" })).toBeVisible();
    await expect(page.getByRole("link", { name: /^Help/ })).toHaveCount(0);
    await expectAccessible(page);

    await signInAsAdmin(page);
    await expect(page.getByRole("link", { name: /^Help/ })).toHaveCount(0);
    await expectAccessible(page);
  });
});

test.describe("Help link (HELP_CHAT_URL unset)", () => {
  test("AC3: no Help link appears and the page renders without errors", async ({ browser }) => {
    const context = await browser.newContext({ baseURL: UNSET_BASE_URL });
    const page = await context.newPage();
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));

    for (const path of ["/quote", "/listings", "/"]) {
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      await expect(page.getByRole("banner").getByRole("link", { name: "Get a quote" })).toBeVisible();
      await page.waitForLoadState("networkidle"); // the Help link streams in, so wait before asserting absence
      await expect(page.getByRole("link", { name: /^Help/ })).toHaveCount(0);
    }
    expect(errors).toEqual([]);
    await context.close();
  });
});
