import { expect, type Page } from "@playwright/test";

// Creates a fresh applicant with a saved profile, so a test never depends on (or changes) the demo accounts
export async function signUpWithProfile(page: Page): Promise<void> {
  const stamp = Date.now();
  await page.goto("/signup");
  await page.getByLabel("Email").fill(`e2e.${stamp}@example.test`);
  await page.getByLabel("Password").fill("a-long-enough-password");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL("/");

  await page.goto("/profile");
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
