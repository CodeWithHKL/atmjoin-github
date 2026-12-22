import { expect, type Page } from "@playwright/test";

// Creates a fresh applicant with a saved profile, so a test never depends on (or changes) the demo accounts
export async function signUpWithProfile(page: Page): Promise<void> {
  const stamp = Date.now();
  await page.goto("/signup");
  await page.getByLabel("Email").fill(`e2e.${stamp}@example.test`);
  await page.getByLabel("Password", { exact: true }).fill("a-long-enough-password");
  await page.getByLabel("Confirm password").fill("a-long-enough-password");
  await page.getByRole("button", { name: "Create account" }).click();
  // New accounts land on their profile, which must be filled in before applying
  await expect(page).toHaveURL("/profile");
  await page.getByLabel("Full name").fill("E2E Person");
  await page.getByLabel("IC number").fill(String(stamp).padStart(12, "0").slice(-12));
  await page.getByLabel("Date of birth").fill("2003-06-15");
  await page.getByLabel("Gender").selectOption("FEMALE");
  await page.getByLabel("Highest education").selectOption("SPM");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByRole("status")).toContainText("Profile saved.");
}

// A 1x1 PNG: real magic bytes, because the server decides the file type from the content
export const TINY_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
  "base64",
);

// Applying needs the three core documents; uploads them on the documents page
export async function uploadCoreDocuments(page: Page): Promise<void> {
  await page.goto("/documents");
  for (const label of ["Identity card (MyKad) copy", "Academic certificate", "Passport-size photograph"]) {
    const row = page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: label, exact: true }) });
    await row.locator('input[type="file"]').setInputFiles({ name: "core.png", mimeType: "image/png", buffer: TINY_PNG });
    await row.getByRole("button", { name: "Upload" }).click();
    await expect(row.getByText("Uploaded: core.png")).toBeVisible();
  }
}

// A fresh applicant with a profile and the core documents, ready to apply
export async function signUpReadyToApply(page: Page): Promise<void> {
  await signUpWithProfile(page);
  await uploadCoreDocuments(page);
}

// Applies through the intake's form, which every intake uses, and answers its plain confirmation
export async function applyThroughForm(page: Page, intakeCode: string): Promise<void> {
  await page.goto(`/careers/intakes/${intakeCode}`);
  // The apply panel's link; the page has other "Apply now" links that lead elsewhere
  await page.getByRole("complementary").getByRole("link", { name: "Apply now" }).click();
  await expect(page).toHaveURL(new RegExp(`/careers/intakes/${intakeCode}/apply$`));
  await page.getByRole("button", { name: "Submit application" }).click();
  await confirmDialog(page, "Submit application");
  await expect(page).toHaveURL(/\/applications$/);
}

// Demo accounts share the seed password (prisma/seed.ts). Set DEMO_PASSWORD to run tests that use them.
export const DEMO_PASSWORD = process.env.DEMO_PASSWORD ?? "";

export async function logInAs(page: Page, email: string): Promise<void> {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(DEMO_PASSWORD);
  await page.getByRole("button", { name: "Log in" }).click();
  // Each role lands on its own home page (lib/auth/home.ts)
  const home = email.startsWith("recruiter.")
    ? "/recruiter/intakes"
    : email.startsWith("admin@")
      ? "/admin/metrics"
      : "/applications";
  await expect(page).toHaveURL(home);
}

// The app asks before anything irreversible, in a modal. Answers it by pressing its confirm button.
// Applying and withdrawing also show a six-digit number to type back first: pass typeNumber.
export async function confirmDialog(page: Page, confirmLabel: string, typeNumber = false): Promise<void> {
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  if (typeNumber) await dialog.getByLabel(/^Type \d{3} \d{3} to confirm$/).fill(await shownNumber(page));
  await dialog.getByRole("button", { name: confirmLabel, exact: true }).click();
  await expect(dialog).toBeHidden();
}

/** The six digits the open confirmation asks for, read from its label like a person reads the screen. */
export async function shownNumber(page: Page): Promise<string> {
  const label = await page.getByRole("dialog").locator('label[for="feedback-dialog-typed"]').textContent();
  const digits = label?.match(/\d{3} \d{3}/)?.[0];
  if (!digits) throw new Error(`No confirmation number in "${label}"`);
  return digits.replace(" ", "");
}
