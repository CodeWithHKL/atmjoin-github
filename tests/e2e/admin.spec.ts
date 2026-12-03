import { expect, test } from "@playwright/test";
import { applyThroughForm, confirmDialog, DEMO_PASSWORD, logInAs, signUpReadyToApply } from "./helpers";
import { createOpenIntake, retireIntake } from "./open-intake";

test.skip(!DEMO_PASSWORD, "Set DEMO_PASSWORD to the seed password to run the super admin tests");

const ADMIN = "admin@demo.atmjoin.test";

test("metrics show counts for all three branches and no personal data", async ({ page }) => {
  await logInAs(page, ADMIN);
  await page.goto("/admin/metrics");
  for (const branch of ["Army (TDM)", "Navy (TLDM)", "Air Force (TUDM)"]) {
    await expect(page.getByRole("heading", { name: branch })).toBeVisible();
  }
  // The page itself; the account menu names the signed-in admin
  await expect(page.getByRole("main").getByText("@demo.atmjoin.test")).toHaveCount(0);
});

test("the branch filter compares all, some, or one branch with charts", async ({ page }) => {
  await logInAs(page, ADMIN);
  await page.goto("/admin/metrics");

  // Every branch by default: comparison charts and the filter at "All branches"
  await expect(page.getByRole("link", { name: "All branches" })).toHaveAttribute("aria-current", "true");
  await expect(page.getByRole("heading", { name: "Applications by status" })).toBeVisible();
  await expect(page.locator("svg.recharts-surface").first()).toBeVisible();
  await expect(page.getByText("Comparing Army (TDM), Navy (TLDM), Air Force (TUDM)")).toBeVisible();

  // From "all", a branch focuses the view on it: its own funnel, and only its numbers (Army is the branch with applicants)
  await page.getByRole("link", { name: "Army (TDM)" }).first().click();
  await expect(page).toHaveURL(/branches=ARMY$/);
  await expect(page.getByText("Showing Army (TDM)")).toBeVisible();
  // Each branch keeps its own colour: the swatch is the branch green, and the tiles and cards get a green edge
  await expect(page.getByRole("link", { name: "Army (TDM)" }).first().locator("span")).toHaveCSS(
    "background-color",
    "rgb(21, 128, 61)",
  );
  await expect(page.locator("dl > div").first()).toHaveCSS("border-top-color", "rgb(21, 128, 61)");
  await expect(page.getByRole("heading", { name: "Applicants by stage" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Navy (TLDM)" })).toHaveCount(0);

  // Adding a branch turns it back into a comparison of just those two
  await page.getByRole("link", { name: "Air Force (TUDM)" }).first().click();
  await expect(page).toHaveURL(/branches=ARMY,AIR_FORCE$/);
  await expect(page.getByText("Comparing Army (TDM), Air Force (TUDM)")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Navy (TLDM)" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Applications by status" })).toBeVisible();

  // A stale or junk filter still shows every branch
  await page.goto("/admin/metrics?branches=MOON");
  await expect(page.getByRole("heading", { name: "Army (TDM)" })).toBeVisible();
});

test("the year picker defaults to this year and keeps the branch choice", async ({ page }) => {
  const thisYear = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kuala_Lumpur" }).slice(0, 4);
  await logInAs(page, ADMIN);
  await page.goto("/admin/metrics");

  // One dropdown, not a chip per year; it starts on the current year, and the page says so
  const year = page.getByLabel("Year");
  await expect(year).toHaveValue(thisYear);
  await expect(page.getByText(`Comparing Army (TDM), Navy (TLDM), Air Force (TUDM), ${thisYear}`)).toBeVisible();
  await expect(year.locator("option").first()).toHaveText("All years");

  // All years is one choice away, and branches picked afterwards keep it
  await year.selectOption("all");
  // A form sends every dropdown, so the default track rides along as track=all
  await expect(page).toHaveURL(/year=all(&track=all)?$/);
  await expect(page.getByText(/Comparing .*, all years, all tracks\./)).toBeVisible();
  await page.getByRole("link", { name: "Army (TDM)" }).first().click();
  await expect(page).toHaveURL(/branches=ARMY&year=all$/);

  // And a year picked while a branch is chosen keeps the branch
  await page.getByLabel("Year").selectOption(thisYear);
  await expect(page).toHaveURL(new RegExp(`branches=ARMY&year=${thisYear}(&track=all)?$`));
  await expect(page.getByText("Showing Army (TDM)")).toBeVisible();
});

test("the track dropdown filters the metrics and keeps the other choices", async ({ page }) => {
  await logInAs(page, ADMIN);
  await page.goto("/admin/metrics?branches=ARMY&year=all");

  // Starts on every track, with the three tracks to pick from
  const track = page.getByLabel("Track");
  await expect(track).toHaveValue("all");
  await expect(track.locator("option")).toHaveText(["All tracks", "Officer", "Enlistment", "Specialist"]);
  await expect(page.getByText("all tracks", { exact: false }).first()).toBeAttached();

  // Choosing a track keeps the branch and the year, and the page says which intakes it shows
  await track.selectOption("OFFICER");
  await expect(page).toHaveURL(/branches=ARMY&year=all&track=OFFICER$/);
  await expect(page.getByText("Showing Army (TDM), all years, Officer intakes")).toBeVisible();

  // Changing the year keeps the track, and a branch chip keeps both
  await page.getByLabel("Year").selectOption("all");
  await expect(page).toHaveURL(/track=OFFICER/);
  await page.getByRole("link", { name: "Navy (TLDM)" }).first().click();
  await expect(page).toHaveURL(/year=all&track=OFFICER$/);
  await expect(page.getByLabel("Track")).toHaveValue("OFFICER");

  // A junk track shows every track again
  await page.goto("/admin/metrics?track=PILOT");
  await expect(page.getByLabel("Track")).toHaveValue("all");
});

test("a recruiter is told the admin pages are not for them", async ({ page }) => {
  await logInAs(page, "recruiter.army@demo.atmjoin.test");
  await page.goto("/admin/recruiters");
  await expect(page.getByText("This page is for super admin accounts.")).toBeVisible();
});

test("the super admin creates a recruiter, who can log in until deactivated", async ({
  page,
  browser,
}) => {
  const stamp = Date.now();
  const email = `e2e.recruiter.${stamp}@example.test`;
  const name = `E2E Recruiter ${stamp}`;
  const serviceNumber = `E2E-${stamp}`;
  const password = "temporary-password-123";
  await logInAs(page, ADMIN);
  await page.goto("/admin/recruiters");

  await page.getByLabel("Full name", { exact: true }).fill(name);
  await page.getByLabel("Service number", { exact: true }).fill(serviceNumber);
  await page.getByLabel("Email", { exact: true }).first().fill(email);
  await page.getByLabel("Temporary password").fill(password);
  await page.getByLabel("Branch", { exact: true }).selectOption("NAVY");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Account created.")).toBeVisible();

  const baseURL = test.info().project.use.baseURL;
  const login = async (withPassword = password) => {
    const recruiter = await (await browser.newContext({ baseURL })).newPage();
    await recruiter.goto("/login");
    await recruiter.getByLabel("Email").fill(email);
    await recruiter.getByLabel("Password", { exact: true }).fill(withPassword);
    await recruiter.getByRole("button", { name: "Log in" }).click();
    return recruiter;
  };

  const working = await login();
  // A recruiter lands straight on their own intakes
  await expect(working).toHaveURL("/recruiter/intakes");
  await expect(working.getByText("Navy Officer Cadet Intake 2027")).toBeVisible();

  // Search for the new account and open its page
  await page.goto(`/admin/recruiters?q=${encodeURIComponent(email)}`);
  const row = page.getByRole("listitem").filter({ hasText: email });
  await expect(row).toContainText(serviceNumber);
  await row.getByRole("link", { name }).click();
  await expect(page.getByRole("heading", { level: 1, name })).toBeVisible();
  const account = page.getByRole("region", { name: "Account" });
  await expect(account).toContainText("Navy (TLDM)");
  await expect(account).toContainText(serviceNumber);

  // A misspelled name is corrected on the same page
  await page.locator("#edit-recruiter-name").fill(`${name} Corrected`);
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Details saved.")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1, name: `${name} Corrected` })).toBeVisible();

  // A forgotten password is replaced with a new temporary one; the old one stops working
  const newPassword = "brand-new-password-456";
  await page.getByLabel("New temporary password").fill(newPassword);
  await page.getByRole("button", { name: "Set password" }).click();
  await confirmDialog(page, "Set password");
  await expect(page.getByText("New temporary password set.")).toBeVisible();
  const withOld = await login();
  await expect(withOld.getByRole("main").getByRole("alert")).toBeVisible();
  const withNew = await login(newPassword);
  await expect(withNew).toHaveURL("/recruiter/intakes");

  // Deactivate it from the same page
  await page.getByRole("button", { name: "Deactivate" }).click();
  await confirmDialog(page, "Deactivate");
  await expect(page.getByText("Saved.", { exact: true })).toBeVisible();

  // Takes effect on the very next request, even for the already signed-in session
  await working.goto("/recruiter/intakes");
  await expect(working).toHaveURL(/\/login/);
  const refused = await login(newPassword);
  await expect(refused.getByRole("main").getByRole("alert")).toContainText("cannot log in");
});

test("a super admin finds an applicant in any branch and sees their details and applications", async ({
  page,
  browser,
}) => {
  // Signs up, uploads three files and applies before the admin part: about 20 s alone, more under a parallel run
  test.slow();
  const intake = createOpenIntake();
  const baseURL = test.info().project.use.baseURL;
  const applicantContext = await browser.newContext({ baseURL });
  const applicant = await applicantContext.newPage();
  try {
    await signUpReadyToApply(applicant);
    await applyThroughForm(applicant, intake.code);
    await applicant.goto("/applications");
    const code =
      (
        await applicant
          .getByText(/APP-ARMY-\d{4}-\d{4}/)
          .first()
          .innerText()
      ).match(/APP-ARMY-\d{4}-\d{4}/)?.[0] ?? "";
    expect(code).not.toBe("");

    await logInAs(page, ADMIN);
    await page.goto("/admin/applicants");
    await expect(page.getByRole("heading", { level: 1, name: "Applicants" })).toBeVisible();
    // Search by the application code across every branch
    await page.getByLabel("Name, email, application code or IC number").fill(code);
    await page.getByRole("button", { name: "Search" }).click();
    const row = page.getByRole("listitem").filter({ hasText: code });
    await expect(row).toContainText("E2E Person");
    await expect(row).toContainText("Army (TDM)");

    // Their page: submitted details with the IC number, and each application with its Medical line
    await row.getByRole("link", { name: "E2E Person" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "E2E Person" })).toBeVisible();
    await expect(page.getByRole("region", { name: "Details" })).toContainText(/IC number\s*\d{12}/);
    const applications = page.getByRole("region", { name: "Applications" });
    await expect(applications).toContainText(intake.title);
    await expect(applications).toContainText("Medical: No medical result yet.");
    // The files sent with the application open for the super admin
    const photoLink = applications.getByRole("link", { name: /View Passport-size photograph/ });
    const photoResponse = await page.request.get((await photoLink.getAttribute("href")) ?? "");
    expect(photoResponse.status()).toBe(200);
  } finally {
    await applicantContext.close();
    retireIntake(intake.id);
  }
});

test("a long audit log shows a windowed pager, not a button for every page", async ({ page }) => {
  await logInAs(page, ADMIN);
  await page.goto("/admin/audit?page=4");
  const pager = page.getByRole("navigation", { name: "Pagination" });
  await expect(pager).toBeVisible();

  // Needs enough entries for more than seven pages; a fresh database has fewer, so there is nothing to window
  const pageLinks = pager.getByRole("link", { name: /^Page \d+$/ });
  const labels = await pageLinks.evaluateAll((links) => links.map((link) => link.getAttribute("aria-label") ?? ""));
  const last = Math.max(...labels.map((label) => Number(label.replace("Page ", ""))));
  test.skip(last <= 7, "The audit log needs more than 7 pages to show a windowed pager");

  // First, last, and a window around page 4, with the gap marked: far fewer links than pages
  expect(labels.length).toBeLessThanOrEqual(9);
  await expect(pager.getByRole("link", { name: "Page 1", exact: true })).toBeVisible();
  await expect(pager.getByRole("link", { name: `Page ${last}`, exact: true })).toBeVisible();
  await expect(pager.getByRole("link", { name: "Page 4", exact: true })).toHaveAttribute("aria-current", "page");
  await expect(pager.getByText("…")).toHaveCount(1);

  // Following the last link lands on the last page, whose window ends there
  await pager.getByRole("link", { name: `Page ${last}`, exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`page=${last}$`));
  await expect(pager.getByRole("link", { name: `Page ${last}`, exact: true })).toHaveAttribute("aria-current", "page");
});

test("the audit log searches actor, action and entity from one box", async ({ page }) => {
  await logInAs(page, ADMIN);
  await page.goto("/admin/audit");
  const search = page.getByLabel("Search actor, action or entity");
  await search.fill("recruiter.army");
  await page.getByRole("button", { name: "Filter" }).click();
  await expect(page).toHaveURL(/\/admin\/audit\?q=recruiter\.army/);
  // Every row on the page was done by that account
  const actors = page.getByRole("row").locator("td:nth-child(2)");
  await expect(actors.first()).toContainText("recruiter.army@demo.atmjoin.test");
  for (const actor of await actors.allInnerTexts()) expect(actor).toContain("recruiter.army@demo.atmjoin.test");

  // An action word works the same way, and the box keeps what was typed
  await search.fill("publish");
  await page.getByRole("button", { name: "Filter" }).click();
  await expect(search).toHaveValue("publish");
  await expect(page.getByRole("cell", { name: /publish/ }).first()).toBeVisible();
});

test("the temporary password for a new recruiter can be shown and hidden", async ({ page }) => {
  await logInAs(page, ADMIN);
  await page.goto("/admin/recruiters");
  const field = page.getByLabel("Temporary password");
  await field.fill("Temporary-Pass-1");
  await expect(field).toHaveAttribute("type", "password");
  await page.getByRole("button", { name: "Show password" }).click();
  await expect(field).toHaveAttribute("type", "text");
  await page.getByRole("button", { name: "Hide password" }).click();
  await expect(field).toHaveAttribute("type", "password");
});

test("the super admin browses every branch's intakes read-only and reaches their applicants", async ({ page }) => {
  const intake = createOpenIntake();
  try {
    await logInAs(page, ADMIN);
    await page.goto("/admin/intakes");
    await expect(page.getByRole("heading", { level: 1, name: "Intakes" })).toBeVisible();
    // Narrow to the Army and find the intake by its code
    await page.getByRole("link", { name: "Army (TDM)", exact: true }).click();
    await page.getByPlaceholder("Search by title or code").fill(intake.code);
    await page.getByRole("button", { name: "Search" }).click();
    const row = page.getByRole("listitem").filter({ hasText: intake.code });
    await expect(row).toContainText("Army (TDM)");
    await row.getByRole("link", { name: intake.title }).click();

    await expect(page.getByRole("heading", { level: 1, name: intake.title })).toBeVisible();
    await expect(page.getByText("Read-only: the branch's recruiters manage this intake.")).toBeVisible();
    await expect(page.getByRole("region", { name: "Overview" })).toContainText(intake.code);
    await expect(page.getByRole("region", { name: "Stages" })).toContainText("Verification");
    await expect(page.getByRole("region", { name: "Criteria" })).toContainText("Score weights");
    // Nothing to change here
    for (const action of ["Publish", "Save changes", "Finalize stage", "Delete draft"]) {
      await expect(page.getByRole("button", { name: action })).toHaveCount(0);
    }

    await page.getByRole("link", { name: "View applicants" }).click();
    await expect(page).toHaveURL(`/admin/applicants?intakeId=${intake.id}`);
    await expect(page.getByLabel("Intake")).toHaveValue(intake.id);
  } finally {
    retireIntake(intake.id);
  }
});
