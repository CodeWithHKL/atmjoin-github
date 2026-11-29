import { expect, test } from "@playwright/test";
import { signUpWithProfile, confirmDialog, shownNumber } from "./helpers";
import { createOpenIntake, retireIntake } from "./open-intake";

test("an applicant applies, follows the application, and withdraws", async ({ page }) => {
  const intake = createOpenIntake();
  try {
    await signUpWithProfile(page);

    await page.goto(`/careers/intakes/${intake.code}`);
    await page.getByRole("button", { name: "Apply now" }).click();

    // Applying asks plainly, naming the intake, with no number to type
    const dialog = page.getByRole("dialog");
    await expect(dialog).toContainText(intake.title);
    await expect(dialog.getByLabel(/^Type \d{3} \d{3} to confirm$/)).toHaveCount(0);
    await dialog.getByRole("button", { name: "Apply", exact: true }).click();
    await expect(page.getByText("Your application was submitted.")).toBeVisible();

    // The intake lists mark what this applicant has already applied to
    await page.goto("/careers/intakes?branch=army&track=enlistment");
    const listed = page.getByRole("listitem").filter({ hasText: intake.title });
    await expect(listed.getByText("Applied", { exact: true })).toBeVisible();

    await page.goto("/applications");
    const card = page.getByRole("listitem").filter({ hasText: intake.title });
    await expect(card).toContainText("In progress");
    // Each status has its own colour, and the card carries the branch identity and the track label
    await expect(card.getByText("In progress", { exact: true })).toHaveCSS(
      "background-color",
      "rgb(29, 78, 216)",
    );
    await expect(card.getByText("Army (TDM)")).toBeVisible();
    await expect(card.getByText("Enlistment", { exact: true })).toBeVisible();
    await expect(card.getByText("Verification", { exact: true })).toBeVisible();
    await expect(card).toContainText("In review");
    await expect(card).toContainText("TBA");

    // Withdrawing is hard to undo: it stays locked until the number shown is typed back
    await card.getByRole("button", { name: "Withdraw application" }).click();
    const withdrawDialog = page.getByRole("dialog");
    await expect(withdrawDialog).toContainText(intake.title);
    const withdrawButton = withdrawDialog.getByRole("button", { name: "Withdraw application", exact: true });
    await expect(withdrawButton).toBeDisabled();
    const digits = await shownNumber(page);
    const box = withdrawDialog.getByLabel(/^Type \d{3} \d{3} to confirm$/);
    // One digit off stays locked
    await box.fill(`${digits.slice(0, 5)}${(Number(digits[5]) + 1) % 10}`);
    await expect(withdrawButton).toBeDisabled();
    // Typed with the space as shown, it unlocks
    await box.fill(`${digits.slice(0, 3)} ${digits.slice(3)}`);
    await expect(withdrawButton).toBeEnabled();
    await withdrawButton.click();
    await expect(card).toContainText("You withdrew this application.");
    await expect(card.getByText("Withdrawn", { exact: true })).toHaveCSS(
      "background-color",
      "rgb(107, 114, 128)",
    );
    await expect(card.getByRole("button", { name: "Withdraw application" })).toHaveCount(0);

    await page.goto("/careers/intakes?branch=army&track=enlistment");
    await expect(page.getByRole("listitem").filter({ hasText: intake.title })).toBeVisible();
    await expect(
      page
        .getByRole("listitem")
        .filter({ hasText: intake.title })
        .getByText("Applied", { exact: true }),
    ).toHaveCount(0);
    await page.goto("/applications");
    // Withdrawn applications can be found under their own filter
    await page.getByRole("link", { name: "Withdrawn" }).click();
    await expect(page.getByRole("listitem").filter({ hasText: intake.title })).toBeVisible();

    // While the intake is open, a withdrawn applicant may apply again; the old application stays on record
    await page.goto(`/careers/intakes/${intake.code}`);
    await expect(page.getByText("You withdrew an earlier application.")).toBeVisible();
    await page.getByRole("button", { name: "Apply now" }).click();
    await confirmDialog(page, "Apply");
    await expect(page.getByText("Your application was submitted.")).toBeVisible();
    await page.goto("/applications");
    const cards = page.getByRole("listitem").filter({ hasText: intake.title });
    await expect(cards).toHaveCount(2);
    await expect(cards.getByText("Withdrawn", { exact: true })).toBeVisible();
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
    await confirmDialog(page, "Apply");
    await expect(page.getByText("You are above the maximum age.")).toBeVisible();
  } finally {
    retireIntake(intake.id);
  }
});
