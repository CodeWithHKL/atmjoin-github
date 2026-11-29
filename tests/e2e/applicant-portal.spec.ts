import { expect, test } from "@playwright/test";
import { signUpWithProfile, TINY_PNG, confirmDialog } from "./helpers";

test("a new applicant sees an empty applications page with a way to browse intakes", async ({
  page,
}) => {
  await signUpWithProfile(page);
  await page.goto("/applications");
  await expect(page.getByRole("heading", { name: "My applications" })).toBeVisible();
  await expect(page.getByText("You have not applied to any intake yet.")).toBeVisible();
  await expect(page.getByRole("link", { name: "Browse intakes" })).toBeVisible();
});

test("an applicant can upload, view and remove a document", async ({ page }) => {
  await signUpWithProfile(page);
  await page.goto("/documents");
  // Three required documents and six asked for by some intakes
  await expect(page.getByText("Not uploaded")).toHaveCount(9);

  const photo = page.getByRole("listitem").filter({ hasText: "Passport-size photograph" });
  await photo
    .locator('input[type="file"]')
    .setInputFiles({ name: "photo.png", mimeType: "image/png", buffer: TINY_PNG });
  await photo.getByRole("button", { name: "Upload" }).click();
  await expect(photo.getByText("Uploaded: photo.png")).toBeVisible();
  await expect(page.getByText("Not uploaded")).toHaveCount(8);

  await photo.getByRole("button", { name: "Remove" }).click();
  await confirmDialog(page, "Remove");
  await expect(page.getByText("Not uploaded")).toHaveCount(9);
});

test("an applicant uploads a document that only some intakes ask for", async ({ page }) => {
  await signUpWithProfile(page);
  await page.goto("/documents");
  await expect(page.getByRole("heading", { name: "Asked for by some intakes" })).toBeVisible();

  const spm = page.getByRole("listitem").filter({ hasText: "SPM certificate" });
  await spm
    .locator('input[type="file"]')
    .setInputFiles({ name: "spm.png", mimeType: "image/png", buffer: TINY_PNG });
  await spm.getByRole("button", { name: "Upload" }).click();
  await expect(spm.getByText("Uploaded: spm.png")).toBeVisible();
  await expect(spm.getByRole("button", { name: "Replace" })).toBeVisible();
});

test("a file that is not a PDF or image is refused", async ({ page }) => {
  await signUpWithProfile(page);
  await page.goto("/documents");
  const certificate = page.getByRole("listitem").filter({ hasText: "Academic certificate" });
  await certificate.locator('input[type="file"]').setInputFiles({
    name: "fake.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("not really a pdf"),
  });
  await certificate.getByRole("button", { name: "Upload" }).click();
  await expect(certificate.getByRole("alert")).toContainText(
    "Only PDF, JPEG and PNG files are accepted.",
  );
});

test("notifications and announcements pages load for an applicant", async ({ page }) => {
  await signUpWithProfile(page);
  await page.goto("/notifications");
  // While the layout streams in, the signed-out navbar fallback briefly holds a second copy of the page body
  await expect(page.getByText("No notifications yet.").first()).toBeVisible();
  await page.getByRole("link", { name: "Announcements" }).click();
  await expect(page.getByText("No announcements.").first()).toBeVisible();
});

test("the portal pages send a visitor to log in", async ({ page }) => {
  for (const path of ["/applications", "/documents", "/notifications"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/login/);
  }
});

test("a confirmation can be cancelled with its button or Escape, and a success shows as a toast", async ({
  page,
}) => {
  await signUpWithProfile(page);
  await page.goto("/documents");
  const photo = page.getByRole("listitem").filter({ hasText: "Passport-size photograph" });
  await photo
    .locator('input[type="file"]')
    .setInputFiles({ name: "photo.png", mimeType: "image/png", buffer: TINY_PNG });
  await photo.getByRole("button", { name: "Upload" }).click();
  await expect(photo.getByText("Uploaded: photo.png")).toBeVisible();
  await expect(page.getByText("Passport-size photograph uploaded.")).toBeVisible();

  const dialog = page.getByRole("dialog");
  // Cancel keeps the document
  await photo.getByRole("button", { name: "Remove" }).click();
  await expect(dialog.getByRole("heading", { name: "Remove this document?" })).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Cancel" })).toBeFocused();
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(dialog).toBeHidden();
  await expect(photo.getByText("Uploaded: photo.png")).toBeVisible();

  // So does Escape
  await photo.getByRole("button", { name: "Remove" }).click();
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(photo.getByText("Uploaded: photo.png")).toBeVisible();

  await photo.getByRole("button", { name: "Remove" }).click();
  await confirmDialog(page, "Remove");
  await expect(page.getByText("Document removed.")).toBeVisible();
  await expect(page.getByText("Not uploaded")).toHaveCount(9);
});

test("a failed action shows an error alert that can be closed", async ({ page }) => {
  await signUpWithProfile(page);
  await page.goto("/documents");
  const certificate = page.getByRole("listitem").filter({ hasText: "Academic certificate" });
  await certificate
    .locator('input[type="file"]')
    .setInputFiles({
      name: "fake.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("not really a pdf"),
    });
  await certificate.getByRole("button", { name: "Upload" }).click();
  const alert = certificate.getByRole("alert");
  await expect(alert).toContainText("Only PDF, JPEG and PNG files are accepted.");
  await alert.getByRole("button", { name: "Close" }).click();
  await expect(alert).toHaveCount(0);
});
