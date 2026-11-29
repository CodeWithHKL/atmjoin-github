import { expect, test } from "@playwright/test";
import { DEMO_PASSWORD, logInAs, signUpWithProfile, confirmDialog } from "./helpers";
import { createOpenIntake, retireIntake } from "./open-intake";

test.skip(!DEMO_PASSWORD, "Set DEMO_PASSWORD to the seed password to run the super admin tests");

const ADMIN = "admin@demo.atmjoin.test";

test("metrics show counts for all three branches and no personal data", async ({ page }) => {
  await logInAs(page, ADMIN);
  await page.goto("/admin/metrics");
  for (const branch of ["Army (TDM)", "Navy (TLDM)", "Air Force (TUDM)"]) {
    await expect(page.getByRole("heading", { name: branch })).toBeVisible();
  }
  await expect(page.getByText("@demo.atmjoin.test")).toHaveCount(0);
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
  const email = `e2e.recruiter.${Date.now()}@example.test`;
  const password = "temporary-password-123";
  await logInAs(page, ADMIN);
  await page.goto("/admin/recruiters");

  await page.getByLabel("Email", { exact: true }).first().fill(email);
  await page.getByLabel("Temporary password").fill(password);
  await page.getByLabel("Branch", { exact: true }).selectOption("NAVY");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Account created.")).toBeVisible();

  const baseURL = test.info().project.use.baseURL;
  const login = async () => {
    const recruiter = await (await browser.newContext({ baseURL })).newPage();
    await recruiter.goto("/login");
    await recruiter.getByLabel("Email").fill(email);
    await recruiter.getByLabel("Password", { exact: true }).fill(password);
    await recruiter.getByRole("button", { name: "Log in" }).click();
    return recruiter;
  };

  const working = await login();
  await expect(working).toHaveURL("/");
  await working.goto("/recruiter/intakes");
  await expect(working.getByText("Navy Officer Cadet Intake 2027")).toBeVisible();

  // Search for the new account and deactivate it
  await page.goto(`/admin/recruiters?q=${encodeURIComponent(email)}`);
  const row = page.getByRole("listitem").filter({ hasText: email });
  await row.getByRole("button", { name: "Deactivate" }).click();
  await confirmDialog(page, "Deactivate");
  await expect(page.getByText("Saved.")).toBeVisible();

  // Takes effect on the very next request, even for the already signed-in session
  await working.goto("/recruiter/intakes");
  await expect(working).toHaveURL(/\/login/);
  const refused = await login();
  await expect(refused.getByRole("main").getByRole("alert")).toContainText("cannot log in");
});

test("the application cap can be changed and is recorded in the audit log", async ({ page }) => {
  await logInAs(page, ADMIN);
  await page.goto("/admin/settings");
  const cap = page.getByLabel("Limit");
  const original = await cap.inputValue();
  try {
    await cap.fill("3");
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByText("Saved.")).toBeVisible();

    await page.goto("/admin/audit?action=setting.application_cap");
    await expect(page.getByRole("cell", { name: "setting.application_cap" }).first()).toBeVisible();
    await expect(page.getByRole("cell", { name: "intValue" }).first()).toBeVisible();
  } finally {
    await page.goto("/admin/settings");
    await page.getByLabel("Limit").fill(original);
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByText("Saved.")).toBeVisible();
  }
});

test("an IC number is revealed only with a reason, and the audit log never holds it", async ({
  page,
  browser,
}) => {
  const intake = createOpenIntake();
  const baseURL = test.info().project.use.baseURL;
  const applicantContext = await browser.newContext({ baseURL });
  const applicant = await applicantContext.newPage();
  try {
    await signUpWithProfile(applicant);
    await applicant.goto(`/careers/intakes/${intake.code}`);
    await applicant.getByRole("button", { name: "Apply now" }).click();
    await confirmDialog(applicant, "Apply", intake.code);
    await expect(applicant.getByText("Your application was submitted.")).toBeVisible();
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
    await page.goto("/admin/sensitive");
    await page.getByLabel("Application code").fill(code);

    // A short reason is refused and nothing is shown
    await page.getByLabel("Reason").fill("short");
    await page.getByRole("button", { name: "Reveal and record" }).click();
    await expect(page.getByRole("main").getByRole("alert")).toContainText("at least 10 characters");
    await expect(page.getByRole("region", { name: "Revealed" })).toHaveCount(0);

    await page.getByLabel("Reason").fill("Checking a document dispute raised by the applicant");
    await page.getByRole("button", { name: "Reveal and record" }).click();
    const revealed = page.getByRole("region", { name: "Revealed" });
    await expect(revealed).toBeVisible();
    await expect(revealed.getByText(/^\d{12}$/)).toBeVisible();
    const ic = (await revealed.getByText(/^\d{12}$/).innerText()).trim();

    await page.goto("/admin/audit?action=reveal.ic");
    await expect(page.getByRole("cell", { name: "reveal.ic" }).first()).toBeVisible();
    await expect(page.getByText("Checking a document dispute").first()).toBeVisible();
    await expect(page.getByText(ic)).toHaveCount(0);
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
