import { expect, test } from "@playwright/test";
import { DEMO_PASSWORD, logInAs } from "./helpers";

test.skip(!DEMO_PASSWORD, "Set DEMO_PASSWORD to the seed password to run the staff tests");

test("recruiter pages show only the recruiter's menu and no public footer", async ({ page }) => {
  await logInAs(page, "recruiter.army@demo.atmjoin.test");
  await page.goto("/recruiter/applicants");
  await expect(page.getByRole("heading", { level: 1, name: "Applicants" })).toBeVisible();

  const main = page.getByRole("navigation", { name: "Main" });
  await expect(main.getByRole("link")).toHaveText(["Intakes", "Applicants", "Analytics"]);
  await expect(main.getByRole("link", { name: "Careers" })).toHaveCount(0);
  await expect(page.getByRole("contentinfo")).toHaveCount(0);
  // The logo goes to the recruiter's start page
  await expect(page.locator("header a").first()).toHaveAttribute("href", "/recruiter/intakes");

  // The account menu names the account and keeps the way back to the public site
  await page.getByRole("button", { name: "Account menu" }).click();
  const account = page.locator("#nd-acct-menu");
  await expect(account).toContainText("Ahmad Faizal bin Rahman");
  await expect(account).toContainText("recruiter.army@demo.atmjoin.test");
  await expect(account).toContainText("Army (TDM)");
  await expect(account.locator("img")).toHaveAttribute("src", /TDM_Logo/);
  await account.getByRole("link", { name: "View Public Site" }).click();
  await expect(page).toHaveURL("/");

  // Public pages keep the public menu and footer, with the way back to work
  await expect(page.getByRole("navigation", { name: "Main" }).getByRole("link", { name: "Careers" })).toBeVisible();
  await expect(page.getByRole("contentinfo")).toBeVisible();
  await expect(page.getByRole("link", { name: "Recruiter", exact: true })).toHaveAttribute("href", "/recruiter/intakes");
});

test("super admin pages show only the admin menu", async ({ page }) => {
  await logInAs(page, "admin@demo.atmjoin.test");
  await page.goto("/admin/recruiters");
  const main = page.getByRole("navigation", { name: "Main" });
  await expect(main.getByRole("link")).toHaveText(["Metrics", "Recruiters", "Intakes", "Applicants", "Audit log"]);
  await expect(main.getByRole("link", { name: "Recruiters" })).toBeVisible();
  await expect(page.getByRole("contentinfo")).toHaveCount(0);
  await page.getByRole("button", { name: "Account menu" }).click();
  await expect(page.locator("#nd-acct-menu img")).toHaveAttribute("src", /ATM_Logo/);
  // The old in-page section tabs are gone; the navbar carries them
  await expect(page.getByRole("navigation", { name: "Super admin sections" })).toHaveCount(0);
});
