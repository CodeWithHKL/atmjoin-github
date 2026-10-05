import { expect, test } from "@playwright/test";
import { confirmDialog } from "./helpers";

// Demo password is set in prisma/seed.ts (fake data).
const DEMO_PASSWORD = process.env.DEMO_PASSWORD ?? "";
const uniqueEmail = () => `e2e.${Date.now()}@example.test`;

test("a visitor can sign up, is logged in, and can log out", async ({ page }) => {
  await page.goto("/signup");
  await page.getByLabel("Email").fill(uniqueEmail());
  await page.getByLabel("Password").fill("a-long-enough-password");
  await page.getByRole("button", { name: "Create account" }).click();

  await expect(page).toHaveURL("/");
  await page.getByRole("button", { name: "Account menu" }).click();
  await page.getByRole("button", { name: "Logout" }).click();
  // Asks first; cancelling keeps the session
  await expect(page.getByRole("dialog").getByText("Log out?")).toBeVisible();
  await page.getByRole("dialog").getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(page.getByRole("link", { name: "Apply Now" })).toHaveCount(0);
  await page.getByRole("button", { name: "Account menu" }).click();
  await page.getByRole("button", { name: "Logout" }).click();
  await confirmDialog(page, "Log out");
  await expect(page.getByRole("link", { name: "Apply Now" })).toBeVisible();
});

test("a wrong password shows one generic error", async ({ page }) => {
  await page.goto("/login");
  // An address of its own: failures count against the email, and the demo account must not get rate limited
  await page.getByLabel("Email").fill(uniqueEmail());
  await page.getByLabel("Password").fill("definitely-wrong-password");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("wrong");
  await expect(page).toHaveURL(/\/login/);
});

test("a short password is refused at signup", async ({ page }) => {
  await page.goto("/signup");
  await page.getByLabel("Email").fill(uniqueEmail());
  await page.getByLabel("Password").fill("short");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/signup/);
});

test("the demo applicant can log in", async ({ page }) => {
  test.skip(!DEMO_PASSWORD, "Set DEMO_PASSWORD to the seed password to run this");
  await page.goto("/login");
  await page.getByLabel("Email").fill("applicant@demo.atmjoin.test");
  await page.getByLabel("Password").fill(DEMO_PASSWORD);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL("/");
  await expect(page.getByRole("button", { name: "Account menu" })).toBeVisible();
});
