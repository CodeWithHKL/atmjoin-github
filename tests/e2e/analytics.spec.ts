import { expect, test } from "@playwright/test";
import { DEMO_PASSWORD, logInAs, signUpWithProfile, confirmDialog } from "./helpers";
import { createOpenIntake, retireIntake } from "./open-intake";

test.skip(!DEMO_PASSWORD, "Set DEMO_PASSWORD to the seed password to run the recruiter tests");

test("a recruiter sees an intake's analytics once someone has applied", async ({ page, browser }) => {
  const intake = createOpenIntake();
  const recruiterContext = await browser.newContext({ baseURL: test.info().project.use.baseURL });
  try {
    await signUpWithProfile(page);
    await page.goto(`/careers/intakes/${intake.code}`);
    await page.getByRole("button", { name: "Apply now" }).click();
    await confirmDialog(page, "Apply", intake.code);
    await expect(page.getByText("Your application was submitted.")).toBeVisible();

    const recruiter = await recruiterContext.newPage();
    await logInAs(recruiter, "recruiter.army@demo.atmjoin.test");
    await recruiter.goto(`/recruiter/intakes/${intake.id}/analytics`);
    await expect(recruiter.getByRole("link", { name: "Analytics", exact: true }).first()).toBeVisible();

    await expect(recruiter.getByText("Applications", { exact: true }).first()).toBeVisible();
    const funnel = recruiter.getByRole("img", { name: /Verification: 1 reached/ });
    await expect(funnel).toBeVisible();
    // The chart is drawn, and the same numbers are available as a table
    await expect(funnel.locator("svg.recharts-surface").first()).toBeVisible();
    await recruiter.getByText("View as table").first().click();
    await expect(recruiter.getByRole("table", { name: "Applicants by stage" })).toContainText("Verification");
  } finally {
    retireIntake(intake.id);
    await recruiterContext.close();
  }
});

test("the branch analytics page lists the recruiter's own intakes with charts", async ({ page }) => {
  await logInAs(page, "recruiter.army@demo.atmjoin.test");
  await page.goto("/recruiter/analytics");
  await expect(page.getByRole("heading", { name: "Analytics", level: 1 })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Intakes", level: 2 })).toBeVisible();
  await expect(page.getByRole("link", { name: "Open analytics" }).first()).toBeVisible();
  // Another branch's intake never shows up
  await expect(page.getByText("Navy Officer Cadet Intake 2027")).toHaveCount(0);
});

test("the Analytics link in the menu opens the branch page", async ({ page }) => {
  await logInAs(page, "recruiter.army@demo.atmjoin.test");
  await page.goto("/recruiter/intakes");
  await page.getByRole("button", { name: "Account menu" }).click();
  await page.getByRole("link", { name: "Analytics", exact: true }).click();
  await expect(page).toHaveURL(/\/recruiter\/analytics$/);
});

test("an applicant is told the analytics page is not for them", async ({ page }) => {
  await logInAs(page, "applicant@demo.atmjoin.test");
  await page.goto("/recruiter/analytics");
  await expect(page.getByText("This page is for recruiter accounts.")).toBeVisible();
});
