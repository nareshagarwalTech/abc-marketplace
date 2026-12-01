import { expect, expectAccessible, signInAsAdmin, test } from "./fixtures";

test.describe("Staff portal", () => {
  test("staff sign in as a named person and land on the dashboard", async ({ page }) => {
    await signInAsAdmin(page, "maya", "/admin");
    await expect(page.getByText("Maya Lopez, Customer Support")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Dashboard" })).toBeVisible();
    await expect(page.getByTestId("kpi")).toHaveCount(4);
    await expect(page.getByRole("link", { name: "Dashboard" })).toHaveAttribute("aria-current", "page");
    await expectAccessible(page);
  });

  test("the portal is closed to visitors", async ({ page }) => {
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/login$/);
  });

  test("a wrong passcode is refused", async ({ page }) => {
    await page.goto("/admin/login");
    await page.getByLabel("Passcode").fill("not-the-passcode");
    await page.getByRole("button", { name: "Sign in" }).click();
    // Scoped to the form: Next's route announcer is also role=alert.
    await expect(page.locator("form").getByRole("alert")).toContainText("not correct");
  });
});
