import { expect, expectAccessible, signInAsAdmin, test } from "./fixtures";

test.describe("Trade-in journey across customer and staff", () => {
  test("customer accepts, Operations receives and regrades, customer tracks the new price", async ({
    page,
    browser,
  }) => {
    const email = `e2e-${Date.now()}@example.com`;

    // Customer: quote → accept.
    await page.goto("/quote");
    await page.getByLabel("Device").selectOption({ label: "Apple iPhone 13 256GB" });
    await page.getByText("Grade B").click();
    await page.getByRole("button", { name: "Get my price" }).click();
    await expect(page.getByTestId("quote-price")).toHaveText("$192.00"); // $240 x 80%
    const reference = (await page.getByText(/Quote reference:/).textContent())!.replace("Quote reference:", "").trim();
    await page.getByLabel("Email").fill(email);
    await page.getByRole("button", { name: "Accept and send my device" }).click();
    await expect(page.getByTestId("accepted-card")).toBeVisible();
    await expectAccessible(page);

    // Support finds it by email.
    const staff = await (await browser.newContext()).newPage();
    await signInAsAdmin(staff, "maya", "/admin/quotes");
    await staff.getByLabel("Email or reference").fill(email);
    await staff.getByRole("button", { name: "Search" }).click();
    await expect(staff.getByTestId("quote-row")).toHaveCount(1);

    // Operations: received → regrade to C with a reason.
    await signInAsAdmin(staff, "leo", "/admin/trade-ins");
    const card = staff.getByTestId("trade-in").filter({ has: staff.locator(`a[href="/admin/quotes/${reference}"]`) });
    await card.getByRole("button", { name: "Mark received" }).click();
    const received = staff
      .getByTestId("trade-in")
      .filter({ has: staff.locator(`a[href="/admin/quotes/${reference}"]`) });
    await received.getByLabel(/Inspected grade/).selectOption("C");
    await received.getByLabel(/Reason if the grade changed/).fill("Deep scratches on the screen");
    await received.getByRole("button", { name: "Save grade" }).click();
    await expect(staff.getByTestId("trade-in").filter({ hasText: "(quoted B)" }).first()).toBeVisible();
    await expectAccessible(staff);

    // Customer tracks: regraded price and reason.
    await page.goto("/track");
    await page.getByLabel("Quote reference").fill(reference);
    await page.getByLabel("Email").fill(email);
    await page.getByRole("button", { name: "Track" }).click();
    const tracking = page.getByTestId("tracking");
    await expect(tracking).toContainText("graded");
    await expect(tracking).toContainText("$132.00"); // $240 x 55%
    await expect(tracking).toContainText("Deep scratches on the screen");
    await expectAccessible(page);
  });

  test("tracking with the wrong email reveals nothing", async ({ page }) => {
    await page.goto("/track");
    await page.getByLabel("Quote reference").fill("00000000-0000-4000-8000-000000000000");
    await page.getByLabel("Email").fill("nobody@example.com");
    await page.getByRole("button", { name: "Track" }).click();
    await expect(page.locator("form").getByRole("alert")).toContainText("couldn't find");
  });
});

test.describe("Wholesale enquiry", () => {
  test("a buyer enquires about a lot and Wholesale Sales sees it", async ({ page }) => {
    const company = `E2E Buyer ${Date.now()}`;
    await page.goto("/listings");
    await page
      .getByRole("link", { name: /Enquire/ })
      .first()
      .click();
    await expect(page.getByRole("heading", { name: "Enquire about this lot" })).toBeVisible();
    await page.getByLabel("Company").fill(company);
    await page.getByLabel("Work email").fill("buyer@e2e.example.com");
    await page.getByLabel(/Units wanted/).fill("5");
    await page.getByRole("button", { name: "Send enquiry" }).click();
    await expect(page.getByRole("status")).toContainText("got your enquiry");
    await expectAccessible(page);

    await signInAsAdmin(page, "ivy", "/admin/lots");
    const row = page.getByTestId("enquiry-row").filter({ hasText: company });
    await expect(row).toBeVisible();
    await row.getByRole("button", { name: "Mark contacted" }).click();
    await expect(page.getByTestId("enquiry-row").filter({ hasText: company })).toContainText("contacted");
    await expectAccessible(page);
  });
});
