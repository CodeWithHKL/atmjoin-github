import { expect, test } from "@playwright/test";
import { DEMO_PASSWORD, applyThroughForm, logInAs, signUpReadyToApply } from "./helpers";
import { createOpenIntake, retireIntake } from "./open-intake";

test.skip(!DEMO_PASSWORD, "Set DEMO_PASSWORD to the seed password to run the recruiter tests");

test("a recruiter finds an applicant across the branch and opens their applications", async ({ page, browser }) => {
  const intake = createOpenIntake();
  const applicantContext = await browser.newContext({ baseURL: test.info().project.use.baseURL });
  const applicant = await applicantContext.newPage();
  try {
    await signUpReadyToApply(applicant);
    await applyThroughForm(applicant, intake.code);
    const code =
      (await applicant.getByText(/APP-ARMY-\d{4}-\d{4}/).first().innerText()).match(/APP-ARMY-\d{4}-\d{4}/)?.[0] ?? "";
    expect(code).not.toBe("");

    await logInAs(page, "recruiter.army@demo.atmjoin.test");
    await page.goto("/recruiter/applicants");
    await expect(page.getByRole("heading", { level: 1, name: "Applicants" })).toBeVisible();

    // Search by the application code: one person, listed by name only
    await page.getByLabel("Name, email, application code or IC number").fill(code.toLowerCase());
    await page.getByRole("button", { name: "Search" }).click();
    await expect(page).toHaveURL(/\/recruiter\/applicants\?q=/);
    await expect(page.getByText("Showing all 1 applicants")).toBeVisible();
    const row = page.getByRole("listitem").filter({ hasText: code });
    await expect(row).toContainText("E2E Person");
    await expect(row).toContainText(intake.title);

    // The person's page: submitted details with the IC number, then each application to the branch
    await row.getByRole("link", { name: "E2E Person" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "E2E Person" })).toBeVisible();
    const details = page.getByRole("region", { name: "Details" });
    await expect(details).toContainText(/IC number\s*\d{12}/);
    // The email to reach them, on their page only
    await expect(details).toContainText(/Email\s*e2e\.\d+@example\.test/);
    const ic = (await details.innerText()).match(/IC number\s*(\d{12})/)?.[1] ?? "";
    // The list itself never shows it
    await page.goBack();
    await expect(page.getByRole("listitem").filter({ hasText: code })).not.toContainText(ic);
    await page.goForward();
    const applications = page.getByRole("region", { name: "Applications to this branch" });
    await expect(applications).toContainText(intake.title);
    await applications.getByRole("link", { name: "Open application" }).click();
    await expect(page).toHaveURL(new RegExp(`/recruiter/intakes/${intake.id}/applicants/`));

    // And back again from the application page
    await page.getByRole("link", { name: "All applications by this person" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "E2E Person" })).toBeVisible();
  } finally {
    await applicantContext.close();
    retireIntake(intake.id);
  }
});
