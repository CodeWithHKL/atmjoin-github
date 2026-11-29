import { expect, test } from "@playwright/test";
import { TINY_PNG, confirmDialog, signUpWithProfile } from "./helpers";
import { createOpenIntakeWithRequirements, retireIntake } from "./open-intake";

test("an applicant fills in what an intake asks for and the answers are saved to their profile", async ({ page }) => {
  const intake = createOpenIntakeWithRequirements();
  try {
    await signUpWithProfile(page);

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
