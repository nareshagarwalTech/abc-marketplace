import AxeBuilder from "@axe-core/playwright";
import { expect, test as base, type Page } from "@playwright/test";

export const DEV_ADMIN_PASSCODE = "admin-dev-passcode";

/** Fails the test on any serious or critical WCAG 2.1 AA violation. Waits for streamed content first. */
export async function expectAccessible(page: Page) {
  await page.waitForLoadState("networkidle");
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa"]).analyze();
  const serious = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(serious.map((v) => `${v.id}: ${v.help} @ ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
}

/** Signs in to the staff portal as a demo staff member (default Priya, Pricing Ops) and opens the pricing screen. */
export async function signInAsAdmin(page: Page, staffId = "priya", landing = "/admin/pricing") {
  await page.goto("/admin/login");
  await page.getByLabel("Who are you?").selectOption(staffId);
  await page.getByLabel("Passcode").fill(DEV_ADMIN_PASSCODE);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin$/);
  if (landing !== "/admin") await page.goto(landing);
}

export const test = base;
export { expect };
