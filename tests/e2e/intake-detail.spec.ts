import { expect, test } from "@playwright/test";

// These read the public intake list while other specs create and retire intakes, so the first card can vanish
// between the list and the click. One retry covers that without hiding a real failure.
test.describe.configure({ retries: 1 });

test("an intake card opens its detail page with requirements and a TBA schedule", async ({
  page,
}) => {
  await page.goto("/careers/intakes");
  await page.getByRole("link", { name: "View details" }).first().click();

  await expect(page).toHaveURL(/\/careers\/intakes\/[A-Za-z0-9-]+$/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const crumbs = page.getByRole("navigation", { name: "Breadcrumb" });
  await expect(crumbs.getByRole("link", { name: "Home" })).toBeVisible();
  await expect(crumbs.getByRole("link", { name: "Careers" })).toBeVisible();
  await expect(crumbs.getByRole("link", { name: "Intakes" })).toBeVisible();
  await expect(crumbs.locator('[aria-current="page"]')).toHaveText(
    await page.getByRole("heading", { level: 1 }).innerText(),
    {
      ignoreCase: true,
    },
  );
  await expect(page.getByRole("heading", { name: "Requirements" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Physical benchmarks" })).toBeVisible();
  await expect(page.getByText("TBA").first()).toBeVisible();
});

test("a visitor never gets an Apply button; open intakes offer sign up, upcoming ones say when they open", async ({
  page,
}) => {
  await page.goto("/careers/intakes");
  await page.getByRole("link", { name: "View details" }).first().click();

  const panel = page.getByRole("complementary");
  await expect(panel).toContainText(/Sign up|Applications open on|closed/);
  await expect(page.getByRole("button", { name: "Apply now" })).toHaveCount(0);
});

test("an unknown intake code shows the not found page", async ({ page }) => {
  await page.goto("/careers/intakes/NOT-A-REAL-CODE");
  await expect(page.getByText("could not be found")).toBeVisible();
});
