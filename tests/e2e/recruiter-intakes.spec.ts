import { expect, test, type Page } from "@playwright/test";
import { DEMO_PASSWORD, logInAs, confirmDialog } from "./helpers";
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

test("an applicant is told the staff pages are not for them", async ({ page }) => {
  await logInAs(page, "applicant@demo.atmjoin.test");
  for (const path of ["/recruiter/intakes", "/recruiter/applicants"]) {
    await page.goto(path);
    await expect(page.getByText("This page is for recruiter accounts.")).toBeVisible();
  }
  for (const path of ["/admin/intakes", "/admin/applicants", "/admin/recruiters"]) {
    await page.goto(path);
    await expect(page.getByText("This page is for super admin accounts.")).toBeVisible();
  }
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

  await page.getByRole("button", { name: "Delete draft" }).click();
  await confirmDialog(page, "Delete draft");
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
    await page.getByRole("button", { name: "Publish", exact: true }).click();
    await confirmDialog(page, "Publish");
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
    // The button is on the public site; recruiters land in their own area, so open the home page
    await page.goto("/");
    const button = page.getByRole("link", { name: "Recruiter", exact: true });
    await expect(button).toBeVisible();
    await expect(button).toHaveCSS("background-color", colour);
  }
});

test("recruiter pages show a breadcrumb trail that links back up", async ({ page }) => {
  await logInAs(page, "recruiter.army@demo.atmjoin.test");
  // Searched for, because test intakes can push the seeded ones off the first page
  await page.goto("/recruiter/intakes?q=Army+Officer+Cadet");
  await page.getByRole("link", { name: "Army Officer Cadet Intake 2027" }).click();

  const crumbs = page.getByRole("navigation", { name: "Breadcrumb" });
  // The intake's own page ends the trail, so its name is the current page and not a link
  await expect(crumbs.getByRole("link", { name: "Intakes" })).toBeVisible();
  await expect(crumbs.locator('[aria-current="page"]')).toHaveText(
    "Army Officer Cadet Intake 2027",
  );

  await page.getByRole("link", { name: "Stages", exact: true }).click();
  await expect(crumbs.getByRole("link", { name: "Army Officer Cadet Intake 2027" })).toBeVisible();
  await expect(crumbs.locator('[aria-current="page"]')).toHaveText("Stages");

  await page.getByRole("link", { name: "Open worklist" }).first().click();
  await expect(crumbs.getByRole("link", { name: "Stages" })).toBeVisible();
  await expect(crumbs.locator('[aria-current="page"]')).toHaveText("Verification");

  // A parent crumb goes back up one level
  await crumbs.getByRole("link", { name: "Stages" }).click();
  await expect(page).toHaveURL(/\/stages$/);

  await page.goto("/recruiter/intakes/new");
  await expect(crumbs.getByRole("link", { name: "Intakes" })).toBeVisible();
  await expect(crumbs.locator('[aria-current="page"]')).toHaveText("New intake");
});

test("intake status labels and the selected status filter carry the status colour", async ({
  page,
}) => {
  await logInAs(page, "recruiter.army@demo.atmjoin.test");
  await page.goto("/recruiter/intakes?q=Army+Officer+Cadet");
  const row = page.getByRole("listitem").filter({ hasText: "Army Officer Cadet Intake 2027" });
  await expect(row.getByText("Published", { exact: true })).toHaveCSS(
    "background-color",
    "rgb(21, 128, 61)",
  );

  const colours = {
    PUBLISHED: "rgb(21, 128, 61)",
    DRAFT: "rgb(107, 114, 128)",
    COMPLETED: "rgb(29, 78, 216)",
  } as const;
  const names = { PUBLISHED: "Published", DRAFT: "Draft", COMPLETED: "Completed" } as const;
  for (const [status, colour] of Object.entries(colours)) {
    await page.goto(`/recruiter/intakes?status=${status}`);
    const chip = page.getByRole("link", { name: names[status as keyof typeof names], exact: true });
    await expect(chip).toHaveAttribute("aria-current", "true");
    await expect(chip).toHaveCSS("background-color", colour);
  }

  // "All" has no colour of its own, so it keeps the plain filled style
  await page.goto("/recruiter/intakes");
  await expect(page.getByRole("link", { name: "All", exact: true }).first()).toHaveCSS(
    "background-color",
    "rgb(0, 0, 0)",
  );
});

test("the intake list says how many of the matches it is showing", async ({ page }) => {
  await logInAs(page, "recruiter.army@demo.atmjoin.test");
  await page.goto("/recruiter/intakes");
  await expect(page.getByText(/^Showing (all \d+|1 to \d+ of \d+) intakes$/)).toBeVisible();

  // Filtering to a status nobody has shows no count and the empty message
  await page.goto("/recruiter/intakes?q=zzz-no-such-intake");
  await expect(page.getByText("No intakes match.")).toBeVisible();
  await expect(page.getByText(/^Showing /)).toHaveCount(0);
});

test("locked intake fields show a lock, and a draft shows none", async ({ page }) => {
  await logInAs(page, "recruiter.army@demo.atmjoin.test");
  await page.goto("/recruiter/intakes/new");
  await page.getByLabel("Title").fill(`E2E locks ${Date.now()}`);
  await page.getByLabel("Location").fill("Ipoh");
  await saveDraft(page);
  await expect(page).toHaveURL(/\/recruiter\/intakes\/(?!new)[a-z0-9]+$/);
  const id = idFromUrl(page.url());

  try {
    // Nothing is locked before the first application
    const locks = page.locator('[title^="Locked because"]');
    await expect(locks).toHaveCount(0);

    // A completed intake locks every field, with the reason on each lock
    await retireIntake(id);
    await page.reload();
    await expect(page.getByLabel("Title")).toBeDisabled();
    await expect(page.getByLabel("Opens at")).toBeDisabled();
    await expect(locks.first()).toHaveAttribute("title", "Locked because the intake is completed.");
    expect(await locks.count()).toBeGreaterThan(10);
  } finally {
    await retireIntake(id);
  }
});

test("the Stage filter narrows the intake list and the row names its stage", async ({ page }) => {
  await logInAs(page, "recruiter.army@demo.atmjoin.test");
  await page.goto("/recruiter/intakes?q=Army+Officer+Cadet");
  const row = page.getByRole("listitem").filter({ hasText: "Army Officer Cadet Intake 2027" });
  await expect(row).toContainText("Stage: Verification");

  await page.getByRole("link", { name: "Aptitude", exact: true }).click();
  await expect(page).toHaveURL(/stage=APTITUDE/);
  await expect(row).toHaveCount(0);

  await page.getByRole("link", { name: "Verification", exact: true }).click();
  await expect(page).toHaveURL(/stage=VERIFICATION/);
  await expect(row).toBeVisible();
});

test("the Stages page marks the current stage and the progress strip follows it", async ({ page }) => {
  await logInAs(page, "recruiter.army@demo.atmjoin.test");
  await page.goto("/recruiter/intakes?q=Army+Officer+Cadet");
  await page.getByRole("link", { name: "Army Officer Cadet Intake 2027" }).click();
  await page.getByRole("link", { name: "Stages", exact: true }).click();

  const cards = page.locator('li[id^="stage-"]');
  await expect(cards).toHaveCount(5);
  // Exactly one card is the current one, and it is the first stage that is not finalized
  const current = page.locator('li[id^="stage-"][aria-current="step"]');
  await expect(current).toHaveCount(1);
  await expect(current).toContainText("Verification");
  await expect(current).toContainText("Current stage");
  // Later stages say they are upcoming and tell the recruiter why they cannot be finalized yet
  await expect(cards.nth(1)).toContainText("Upcoming");
  await expect(cards.nth(1)).toContainText("Finalize the previous stage first.");
  await expect(cards.nth(1).getByRole("button", { name: "Finalize stage" })).toHaveCount(0);

  const strip = page.getByRole("navigation", { name: "Stage progress" });
  await expect(strip.locator('a[aria-current="step"]')).toContainText("Verification");
});
