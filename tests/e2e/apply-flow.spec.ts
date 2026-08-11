import { expect, test } from "@playwright/test";
import { signUpWithProfile } from "./helpers";
import { createOpenIntake, retireIntake } from "./open-intake";

test("an applicant applies, follows the application, and withdraws", async ({ page }) => {
  const intake = createOpenIntake();
  try {
    await signUpWithProfile(page);

    await page.goto(`/careers/intakes/${intake.code}`);
    await page.getByRole("button", { name: "Apply now" }).click();
    await expect(page.getByText("Your application was submitted.")).toBeVisible();

    await page.goto("/applications");
    const card = page.getByRole("listitem").filter({ hasText: intake.title });
    await expect(card).toContainText("In progress");
    await expect(card.getByText("Verification", { exact: true })).toBeVisible();
    await expect(card).toContainText("In review");
    await expect(card).toContainText("TBA");

    page.once("dialog", (dialog) => dialog.accept());
    await card.getByRole("button", { name: "Withdraw application" }).click();
    await expect(card).toContainText("You withdrew this application.");
    await expect(card.getByRole("button", { name: "Withdraw application" })).toHaveCount(0);

    // Withdrawn applications can be found under their own filter
    await page.getByRole("link", { name: "Withdrawn" }).click();
    await expect(page.getByRole("listitem").filter({ hasText: intake.title })).toBeVisible();
  } finally {
    retireIntake(intake.id);
  }
});

test("an applicant who does not meet the age limit sees why", async ({ page }) => {
  const intake = createOpenIntake();
  try {
    await signUpWithProfile(page);
    // Born in 1980: over the intake's maximum age of 25
    await page.goto("/profile");
    await page.getByLabel("Date of birth").fill("1980-01-01");
    await page.getByRole("button", { name: "Save profile" }).click();
    await expect(page.getByRole("status")).toContainText("Profile saved.");

    await page.goto(`/careers/intakes/${intake.code}`);
    await page.getByRole("button", { name: "Apply now" }).click();
    await expect(page.getByText("You are above the maximum age.")).toBeVisible();
  } finally {
    retireIntake(intake.id);
  }
});
