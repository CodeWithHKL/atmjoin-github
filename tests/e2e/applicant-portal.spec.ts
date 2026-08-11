import { expect, test } from "@playwright/test";
import { signUpWithProfile, TINY_PNG } from "./helpers";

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
  await expect(page.getByText("Not uploaded")).toHaveCount(3);

  const photo = page.getByRole("listitem").filter({ hasText: "Passport-size photograph" });
  await photo
    .locator('input[type="file"]')
    .setInputFiles({ name: "photo.png", mimeType: "image/png", buffer: TINY_PNG });
  await photo.getByRole("button", { name: "Upload" }).click();
  await expect(photo.getByText("Uploaded: photo.png")).toBeVisible();
  await expect(page.getByText("Not uploaded")).toHaveCount(2);

  page.once("dialog", (dialog) => dialog.accept());
  await photo.getByRole("button", { name: "Remove" }).click();
  await expect(page.getByText("Not uploaded")).toHaveCount(3);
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
  await expect(certificate.getByRole("status")).toContainText(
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
