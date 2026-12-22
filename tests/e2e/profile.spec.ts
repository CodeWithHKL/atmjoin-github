import { expect, test } from "@playwright/test";

test("a new applicant completes a profile and sees the saved message", async ({ page }) => {
  await page.goto("/signup");
  await page.getByLabel("Email").fill(`e2e.profile.${Date.now()}@example.test`);
  await page.getByLabel("Password", { exact: true }).fill("a-long-enough-password");
  await page.getByLabel("Confirm password").fill("a-long-enough-password");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL("/profile");

  await page.goto("/profile");
  await page.getByLabel("Full name").fill("E2E Person");
  // A unique 12-digit IC so reruns never collide
  await page.getByLabel("IC number").fill(String(Date.now()).padStart(12, "0").slice(-12));
  await page.getByLabel("Date of birth").fill("2003-06-15");
  await page.getByLabel("Gender").selectOption("FEMALE");
  await page.getByLabel("Highest education").selectOption("DEGREE");
  await page.getByLabel("CGPA").fill("3.40");
  await page.getByRole("button", { name: "Save profile" }).click();

  await expect(page.getByRole("status")).toContainText("Profile saved.");
});

test("an invalid IC number highlights the field", async ({ page }) => {
  await page.goto("/signup");
  await page.getByLabel("Email").fill(`e2e.profile2.${Date.now()}@example.test`);
  await page.getByLabel("Password", { exact: true }).fill("a-long-enough-password");
  await page.getByLabel("Confirm password").fill("a-long-enough-password");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL("/profile");

  await page.goto("/profile");
  await page.getByLabel("Full name").fill("E2E Person");
  await page.getByLabel("IC number").fill("123");
  await page.getByLabel("Date of birth").fill("2003-06-15");
  await page.getByLabel("Gender").selectOption("MALE");
  await page.getByLabel("Highest education").selectOption("SPM");
  await page.getByRole("button", { name: "Save profile" }).click();

  await expect(page.getByText("Enter 12 digits.")).toBeVisible();
});

test("a visitor is sent to log in", async ({ page }) => {
  await page.goto("/profile");
  await expect(page).toHaveURL(/\/login/);
});
