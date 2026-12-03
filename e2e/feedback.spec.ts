import { expect, expectAccessible, test } from "./fixtures";

// The e2e server has no FEEDBACK_TOKEN, so feedback is accepted and logged (see src/server/feedback.ts).
test("a customer sends feedback from the quote page", async ({ page }) => {
  await page.goto("/quote");
  await page.getByRole("button", { name: "Send feedback" }).click();
  const panel = page.getByRole("region", { name: "Send feedback" });
  await expect(panel).toBeVisible();
  await expectAccessible(page);

  await panel.getByRole("button", { name: "Send feedback" }).click();
  await expect(panel.getByRole("alert")).toHaveText("Please write at least a sentence.");

  await panel.getByLabel("A problem").check();
  await panel.getByLabel("Your feedback").fill("I couldn't find my quote again after closing the page.");
  await panel.getByRole("button", { name: "Send feedback" }).click();
  await expect(panel.getByRole("status")).toContainText("product team");
});

test("the staff portal has no feedback button, also after client-side navigation", async ({ page }) => {
  await page.goto("/admin/login");
  await expect(page.getByRole("button", { name: "Send feedback" })).toHaveCount(0);

  await page.goto("/quote");
  const button = page.getByRole("button", { name: "Send feedback" });
  await expect(button).toBeVisible();
  await page.getByRole("banner").getByRole("link", { name: "Staff portal", exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/login$/);
  await expect(button).toHaveCount(0);
  await page.goBack();
  await expect(page).toHaveURL(/\/quote$/);
  await expect(button).toBeVisible();
});
