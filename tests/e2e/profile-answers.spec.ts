import { expect, test } from "@playwright/test";
import { signUpWithProfile } from "./helpers";

test("an applicant saves additional details on their profile, one item at a time", async ({ page }) => {
  await signUpWithProfile(page);
  await page.goto("/profile");
  await expect(page.getByRole("heading", { name: "Additional details" })).toBeVisible();

  // Each item is collapsed, with its state in the summary
  const nextOfKin = page.locator("details").filter({ hasText: "Next of kin" });
  await expect(nextOfKin.locator("summary")).toContainText("Not filled in");
  await nextOfKin.locator("summary").click();

  // Wrong answers are caught on the page, next to the field
  await nextOfKin.getByLabel("Full name").fill("A");
  await nextOfKin.getByLabel("Phone").fill("abc");
  await nextOfKin.getByRole("button", { name: "Save" }).click();
  await expect(nextOfKin.getByText("Enter their name (2 to 120 characters).")).toBeVisible();
  await expect(nextOfKin.getByText("Enter a valid phone number.")).toBeVisible();
  await expect(nextOfKin.getByText("Choose one.")).toBeVisible();

  await nextOfKin.getByLabel("Full name").fill("Siti Aminah");
  await nextOfKin.getByLabel("Relationship to you").selectOption("PARENT");
  await nextOfKin.getByLabel("Phone").fill("012-345 6789");
  await nextOfKin.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Next of kin saved.")).toBeVisible();

  // A list item: SPM results with an added subject
  const spm = page.locator("details").filter({ hasText: "SPM results by subject" });
  await spm.locator("summary").click();
  await spm.getByLabel("Year you sat SPM").fill("2021");
  await spm.getByLabel("Subject 1").fill("Sejarah");
  await spm.getByLabel("Grade 1").selectOption("A");
  await spm.getByRole("button", { name: "Add a subject" }).click();
  await spm.getByLabel("Subject 2").fill("Matematik");
  await spm.getByLabel("Grade 2").selectOption("B+");
  await spm.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("SPM results by subject saved.")).toBeVisible();

  await page.reload();
  await expect(page.locator("details").filter({ hasText: "Next of kin" }).locator("summary")).toContainText("Filled in");
  const reopened = page.locator("details").filter({ hasText: "SPM results by subject" });
  await reopened.locator("summary").click();
  await expect(reopened.getByLabel("Subject 2")).toHaveValue("Matematik");

  // Clearing asks first, then the item is empty again
  await reopened.getByRole("button", { name: "Clear" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Clear", exact: true }).click();
  await expect(page.getByText("SPM results by subject cleared.")).toBeVisible();
  await expect(reopened.locator("summary")).toContainText("Not filled in");
});
