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
    await recruiter.getByLabel("Password").fill(password);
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
