import { expect, test } from "@playwright/test";

test("the footer links to the privacy policy, which says it is a prototype and lists its sections", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("contentinfo").getByRole("link", { name: "Privacy policy" }).click();

  await expect(page).toHaveURL("/privacy");
  await expect(page.getByRole("heading", { level: 1, name: "Privacy policy" })).toBeVisible();
  await expect(page.getByText("not an official Malaysian Armed Forces website")).toBeVisible();

  // The contents list jumps to its section
  await page
    .getByRole("navigation", { name: "On this page" })
    .getByRole("link", { name: "Cookies and browser storage" })
    .click();
  await expect(page).toHaveURL(/#cookies$/);
  await expect(
    page.getByRole("heading", { level: 2, name: /Cookies and browser storage/ }),
  ).toBeInViewport();

  await page.getByRole("link", { name: "contact page" }).click();
  await expect(page).toHaveURL("/guide/contact");
});
