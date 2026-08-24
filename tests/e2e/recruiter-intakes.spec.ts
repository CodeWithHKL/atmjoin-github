import { expect, test, type Page } from "@playwright/test";
import { DEMO_PASSWORD, logInAs } from "./helpers";
import { retireIntake } from "./open-intake";

test.skip(!DEMO_PASSWORD, "Set DEMO_PASSWORD to the seed password to run the recruiter tests");

// An open intake of the same branch and track only warns, never blocks, so confirm it when it shows up
async function saveDraft(page: Page) {
  await page.getByRole("button", { name: "Save draft" }).click();
  const saveAnyway = page.getByRole("button", { name: "Save anyway" });
  const warned = await saveAnyway.waitFor({ state: "visible", timeout: 2500 }).then(
    () => true,
    () => false,
  );
  if (warned) await saveAnyway.click();
}

const idFromUrl = (url: string) => url.split("/").pop() ?? "";

test("a recruiter sees only their own branch's intakes", async ({ page }) => {
  await logInAs(page, "recruiter.navy@demo.atmjoin.test");
  await page.goto("/recruiter/intakes");
  await expect(page.getByRole("heading", { name: "Intakes", level: 1 })).toBeVisible();
  await expect(page.getByText("Navy Officer Cadet Intake 2027")).toBeVisible();
  await expect(page.getByText("Army Officer Cadet Intake 2027")).toHaveCount(0);
});

test("an applicant is told the recruiter pages are not for them", async ({ page }) => {
  await logInAs(page, "applicant@demo.atmjoin.test");
  await page.goto("/recruiter/intakes");
  await expect(page.getByText("This page is for recruiter accounts.")).toBeVisible();
});

test("a recruiter creates a draft, sees the form rules, and deletes the draft", async ({
  page,
}) => {
  await logInAs(page, "recruiter.army@demo.atmjoin.test");
  await page.goto("/recruiter/intakes/new");
  await page.getByLabel("Title").fill(`E2E draft ${Date.now()}`);
  await page.getByLabel("Location").fill("Kuala Lumpur");

  // Switching to enlistment drops the CGPA and the degree minimum
  await page.getByLabel("Track").selectOption("ENLISTMENT");
  await expect(page.getByText("Not used for this track.")).toBeVisible();
  await expect(page.getByLabel("Maximum age")).toHaveValue("25");

  // Weights that do not add up are refused on the page
  await page.getByLabel("Academic").fill("50");
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByText("Weights must sum to 100")).toBeVisible();
  await page.getByLabel("Academic").fill("20");
  await page.getByLabel("Aptitude", { exact: true }).fill("30");
  await page.getByLabel("Physical", { exact: true }).fill("30");
  await page.getByLabel("Interview", { exact: true }).fill("20");

  await saveDraft(page);
  await expect(page).toHaveURL(/\/recruiter\/intakes\/(?!new)[a-z0-9]+$/);
  await expect(page.getByText("Draft", { exact: true }).first()).toBeVisible();

  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Delete draft" }).click();
  await expect(page).toHaveURL(/\/recruiter\/intakes$/);
});

test("a recruiter publishes an intake and it appears to the public", async ({ page, browser }) => {
  await logInAs(page, "recruiter.army@demo.atmjoin.test");
  await page.goto("/recruiter/intakes/new");
  const title = `E2E publish ${Date.now()}`;
  await page.getByLabel("Title").fill(title);
  await page.getByLabel("Location").fill("Kuantan");
  await saveDraft(page);
  await expect(page).toHaveURL(/\/recruiter\/intakes\/(?!new)[a-z0-9]+$/);
  const id = idFromUrl(page.url());

  try {
    page.once("dialog", (dialog) => dialog.accept());
    await page.getByRole("button", { name: "Publish", exact: true }).click();
    await expect(page.getByText("Published", { exact: true }).first()).toBeVisible();

    // A new page does not inherit the configured base URL
    const visitor = await browser.newPage({ baseURL: test.info().project.use.baseURL });
    await visitor.goto("/careers/intakes");
    await expect(visitor.getByText(title)).toBeVisible();
    await visitor.close();
  } finally {
    retireIntake(id);
  }
});

test("the Recruiter button is filled with the recruiter's branch colour", async ({ page }) => {
  const expected = [
    ["recruiter.army@demo.atmjoin.test", "rgb(21, 128, 61)"],
    ["recruiter.navy@demo.atmjoin.test", "rgb(30, 64, 175)"],
    ["recruiter.air_force@demo.atmjoin.test", "rgb(56, 189, 248)"],
  ] as const;
  for (const [email, colour] of expected) {
    await page.context().clearCookies();
    await logInAs(page, email);
    const button = page.getByRole("link", { name: "Recruiter", exact: true });
    await expect(button).toBeVisible();
    await expect(button).toHaveCSS("background-color", colour);
  }
});
