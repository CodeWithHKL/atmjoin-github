import { expect, test, type Page } from "@playwright/test";
import { DEMO_PASSWORD, logInAs, signUpWithProfile, confirmDialog } from "./helpers";
import { closeIntake, createOpenIntake, retireIntake } from "./open-intake";

test.skip(!DEMO_PASSWORD, "Set DEMO_PASSWORD to the seed password to run the recruitment journey");

// One applicant through the whole pipeline: apply, five stages entered by a recruiter, final selection, accepted offer.
// The recruiter and the applicant use separate browser contexts, as two different people would.

async function enterAndFinalize(
  recruiter: Page,
  intakeId: string,
  stage: string,
  stageLabel: string,
  fill: (page: Page) => Promise<void>,
) {
  await recruiter.goto(`/recruiter/intakes/${intakeId}/stages/${stage}`);
  await recruiter.locator("main details > summary").first().click();
  await fill(recruiter);
  await recruiter.getByRole("button", { name: "Save result" }).click();
  await expect(recruiter.getByText("Result saved.")).toBeVisible();

  await recruiter.goto(`/recruiter/intakes/${intakeId}/stages`);
  // The stage cards, not the progress strip's steps, which carry the same names
  const card = recruiter
    .locator('li[id^="stage-"]')
    .filter({ hasText: new RegExp(`\\d\\. ${stageLabel}`) });
  await expect(card.getByText("Ready to finalize.")).toBeVisible();
  await card.getByRole("button", { name: "Finalize stage" }).click();
  await confirmDialog(recruiter, "Finalize stage");
  await expect(card.getByText("Finalized", { exact: true })).toBeVisible();
}

test("an applicant is taken from application to an accepted offer by a recruiter", async ({
  browser,
}) => {
  test.setTimeout(240_000);
  const baseURL = test.info().project.use.baseURL;
  const intake = createOpenIntake();
  const applicantContext = await browser.newContext({ baseURL });
  const recruiterContext = await browser.newContext({ baseURL });
  const applicant = await applicantContext.newPage();
  const recruiter = await recruiterContext.newPage();

  try {
    await signUpWithProfile(applicant);
    await applicant.goto(`/careers/intakes/${intake.code}`);
    await applicant.getByRole("button", { name: "Apply now" }).click();
    await confirmDialog(applicant, "Apply");
    await expect(applicant.getByText("Your application was submitted.")).toBeVisible();

    // Verification can only be finalized once applications have closed
    closeIntake(intake.id);
    await logInAs(recruiter, "recruiter.army@demo.atmjoin.test");

    await enterAndFinalize(recruiter, intake.id, "verification", "Verification", async () => {});
    await enterAndFinalize(recruiter, intake.id, "aptitude", "Aptitude", async (page) => {
      await page.getByLabel("Score (0 to 100)").fill("80");
    });
    await enterAndFinalize(recruiter, intake.id, "medical", "Medical", async (page) => {
      await page.getByLabel("Height (cm)").fill("165");
      await page.getByLabel("Weight (kg)").fill("55");
    });
    await enterAndFinalize(recruiter, intake.id, "physical", "Physical", async (page) => {
      await page.getByLabel("2.4 km run (seconds)").fill("800");
      await page.getByLabel("Push-ups").fill("20");
      await page.getByLabel("Sit-ups").fill("30");
    });

    // The applicant sees outcomes by stage, never scores
    await applicant.goto("/applications");
    await expect(applicant.getByText("Passed").first()).toBeVisible();
    await expect(applicant.getByText("80", { exact: true })).toHaveCount(0);

    // Interview: entered here, finalized together with final selection
    await recruiter.goto(`/recruiter/intakes/${intake.id}/stages/interview`);
    await recruiter.locator("main details > summary").first().click();
    await recruiter.getByLabel("Score (0 to 100)").fill("85");
    await recruiter.getByRole("button", { name: "Save result" }).click();
    await expect(recruiter.getByText("Result saved.")).toBeVisible();

    await recruiter.goto(`/recruiter/intakes/${intake.id}/selection`);
    await expect(
      recruiter.getByText("The ranking and the point formulas are proposals"),
    ).toBeVisible();
    await recruiter.getByRole("button", { name: "Confirm final selection" }).click();
    await confirmDialog(recruiter, "Confirm final selection");
    await expect(recruiter.getByText("Done. 1 selected, 0 waitlisted, 0 rejected.")).toBeVisible();

    await recruiter.reload();
    await expect(recruiter.getByText("Places")).toBeVisible();

    // The applicant answers the offer
    await applicant.goto("/applications");
    await expect(applicant.getByText("you are selected")).toBeVisible();
    await applicant.getByRole("button", { name: "Accept offer" }).click();
    // Accepting is final, so it waits for the number shown to be typed back
    await confirmDialog(applicant, "Accept offer", true);
    await expect(applicant.getByText("Offer accepted.")).toBeVisible();
  } finally {
    await applicantContext.close();
    await recruiterContext.close();
    retireIntake(intake.id);
  }
});
