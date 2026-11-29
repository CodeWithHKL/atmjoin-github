import { expect, test } from "@playwright/test";
import { DEMO_PASSWORD, TINY_PNG, confirmDialog, logInAs, signUpReadyToApply } from "./helpers";
import { createOpenIntakeWithRequirements, retireIntake } from "./open-intake";

test("an applicant fills in what an intake asks for and the answers are saved to their profile", async ({ page }) => {
  const intake = createOpenIntakeWithRequirements();
  try {
    await signUpReadyToApply(page);

    // The intake page lists what is needed and sends the applicant to the form
    await page.goto(`/careers/intakes/${intake.code}`);
    await expect(page.getByRole("heading", { name: "What you'll need" })).toBeVisible();
    await expect(page.getByText("This intake also asks for:")).toBeVisible();
    await page.getByRole("link", { name: "Apply now" }).click();
    await expect(page).toHaveURL(new RegExp(`/careers/intakes/${intake.code}/apply$`));
    await expect(page.getByText("E2E Person")).toBeVisible();

    // Required items left empty are caught on the page
    await page.getByRole("button", { name: "Submit application" }).click();
    const problems = page.getByRole("alert").filter({ hasText: "Check the highlighted items:" });
    await expect(problems).toContainText("Marital status");
    await expect(problems).toContainText("Declarations");
    await expect(page.getByText("This is required.")).toHaveCount(2);

    await page.getByLabel("Marital status", { exact: true }).selectOption("SINGLE");
    await page.getByLabel("I confirm the information I have given is true").check();

    // The server still checks the file
    await page.getByRole("button", { name: "Submit application" }).click();
    await confirmDialog(page, "Submit application");
    const serverProblem = page.getByRole("alert").filter({ hasText: "This intake needs these before you apply:" });
    await expect(serverProblem).toContainText("SPM certificate");

    const spm = page.getByRole("listitem").filter({ hasText: "SPM certificate" });
    await spm.locator('input[type="file"]').setInputFiles({ name: "spm.png", mimeType: "image/png", buffer: TINY_PNG });
    await spm.getByRole("button", { name: "Upload" }).click();
    await expect(spm.getByText("Uploaded: spm.png")).toBeVisible();
    // Uploading refreshes the page, but the answers typed below are kept
    await expect(page.getByLabel("Marital status", { exact: true })).toHaveValue("SINGLE");

    await page.getByRole("button", { name: "Submit application" }).click();
    await confirmDialog(page, "Submit application");
    await expect(page).toHaveURL(/\/applications$/);
    await expect(page.getByText(intake.title).first()).toBeVisible();

    // The answers were written back, so the next form starts with them
    await page.goto("/profile");
    const marital = page.locator("details").filter({ hasText: "Marital status" });
    await expect(marital.locator("summary")).toContainText("Filled in");
  } finally {
    retireIntake(intake.id);
  }
});

test("a recruiter sees what was submitted and reveals a sensitive answer with a reason", async ({ page, browser }) => {
  test.skip(!DEMO_PASSWORD, "Set DEMO_PASSWORD to the seed password to run the recruiter part");
  const intake = createOpenIntakeWithRequirements();
  try {
    await signUpReadyToApply(page);
    await page.goto(`/careers/intakes/${intake.code}/apply`);
    const spm = page.getByRole("listitem").filter({ hasText: "SPM certificate" });
    await spm.locator('input[type="file"]').setInputFiles({ name: "spm.png", mimeType: "image/png", buffer: TINY_PNG });
    await spm.getByRole("button", { name: "Upload" }).click();
    await expect(spm.getByText("Uploaded: spm.png")).toBeVisible();
    await page.getByLabel("Marital status", { exact: true }).selectOption("MARRIED");
    await page.getByLabel("I have been declared bankrupt").check();
    await page.getByLabel("Give details of any 'yes' answer").fill("Discharged in 2024");
    await page.getByLabel("I confirm the information I have given is true").check();
    await page.getByRole("button", { name: "Submit application" }).click();
    await confirmDialog(page, "Submit application");
    await expect(page).toHaveURL(/\/applications$/);

    // The profile stays the applicant's to edit; the application keeps what was submitted
    await page.goto("/profile");
    await page.locator("#fullName").fill("E2E Renamed");
    await page.getByRole("button", { name: "Save profile" }).click();
    await expect(page.getByRole("status")).toContainText("Profile saved.");

    // A separate browser session for the recruiter
    const recruiterContext = await browser.newContext({ baseURL: test.info().project.use.baseURL });
    const recruiter = await recruiterContext.newPage();
    await logInAs(recruiter, "recruiter.army@demo.atmjoin.test");
    await recruiter.goto(`/recruiter/intakes/${intake.id}/applicants`);
    await recruiter.getByRole("listitem").filter({ hasText: "E2E Person" }).getByRole("link", { name: "View documents" }).click();

    // The submitted details, IC number included, as they were when the applicant applied
    const details = recruiter.getByRole("region", { name: "Details" });
    await expect(details).toContainText("E2E Person");
    await expect(details).toContainText(/IC number\s*\d{12}/);
    await expect(details).not.toContainText("E2E Renamed");

    const submitted = recruiter.getByRole("region", { name: "Submitted for this intake" });
    await expect(submitted).toContainText("Married");
    await expect(submitted).toContainText("spm.png");
    // Declarations are sensitive: hidden until revealed with a reason
    await expect(submitted).not.toContainText("Discharged in 2024");
    await submitted.getByRole("button", { name: "Reveal" }).click();
    await submitted.getByLabel("Reason for viewing").fill("Checking the bankruptcy declaration");
    await submitted.getByRole("button", { name: "Reveal" }).click();
    await expect(submitted).toContainText("Discharged in 2024");
    await recruiterContext.close();
  } finally {
    retireIntake(intake.id);
  }
});
