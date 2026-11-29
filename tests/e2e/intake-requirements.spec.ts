import { expect, test, type Page } from "@playwright/test";
import { DEMO_PASSWORD, confirmDialog, logInAs } from "./helpers";

test.skip(!DEMO_PASSWORD, "Set DEMO_PASSWORD to the seed password to run the recruiter tests");

// An open intake of the same branch and track only warns, so confirm it when it shows up
async function saveAndConfirmOverlap(page: Page, button: string) {
  await page.getByRole("button", { name: button }).click();
  const saveAnyway = page.getByRole("button", { name: "Save anyway" });
  const warned = await saveAnyway.waitFor({ state: "visible", timeout: 2500 }).then(
    () => true,
    () => false,
  );
  if (warned) await saveAnyway.click();
}

test("a recruiter chooses an intake's extra requirements and they are saved with it", async ({ page }) => {
  await logInAs(page, "recruiter.army@demo.atmjoin.test");
  await page.goto("/recruiter/intakes/new");
  await page.getByLabel("Title").fill(`E2E requirements ${Date.now()}`);
  await page.getByLabel("Location").fill("Kuala Lumpur");

  await expect(page.getByRole("group", { name: "What applicants must provide" })).toBeVisible();
  await expect(page.getByLabel("Next of kin")).toHaveValue("NONE");
  await page.getByLabel("SPM certificate").selectOption("REQUIRED");
  await page.getByLabel("Marital status").selectOption("OPTIONAL");

  await saveAndConfirmOverlap(page, "Save draft");
  await expect(page).toHaveURL(/\/recruiter\/intakes\/(?!new)[a-z0-9]+$/);

  // Next keeps the previous page (the new-intake form, same labels) hidden in the DOM after navigating,
  // so reload to be sure these checks read the edit form loaded from the database.
  await page.reload();

  // The edit form opens with the saved choices, and a change saves too
  await expect(page.getByLabel("SPM certificate")).toHaveValue("REQUIRED");
  await expect(page.getByLabel("Marital status")).toHaveValue("OPTIONAL");
  await page.getByLabel("Marital status").selectOption("NONE");
  await page.getByLabel("Declarations").selectOption("REQUIRED");
  await saveAndConfirmOverlap(page, "Save changes");
  // The confirmation is a toast, so it stays while the form restarts from the stored intake
  await expect(page.getByText("Intake saved.")).toBeVisible();
  await expect(async () => {
    await page.reload();
    await expect(page.getByLabel("Declarations")).toHaveValue("REQUIRED", { timeout: 1000 });
  }).toPass({ timeout: 15_000 });
  await expect(page.getByLabel("Marital status")).toHaveValue("NONE");

  await page.getByRole("button", { name: "Delete draft" }).click();
  await confirmDialog(page, "Delete draft");
  await expect(page).toHaveURL(/\/recruiter\/intakes$/);
});
