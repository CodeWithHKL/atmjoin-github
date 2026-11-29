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

test("the footer links to the accessibility statement, which names its target and known issues", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("contentinfo").getByRole("link", { name: "Accessibility" }).click();

  await expect(page).toHaveURL("/accessibility");
  await expect(page.getByRole("heading", { level: 1, name: "Accessibility" })).toBeVisible();
  await expect(page.getByText("not an official Malaysian Armed Forces website")).toBeVisible();
  await expect(page.getByText("WCAG) 2.1 at level AA")).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: /Known issues/ })).toBeVisible();
  await expect(page.getByRole("link", { name: "contact page" })).toHaveAttribute(
    "href",
    "/guide/contact",
  );
});

test("the sitemap lists the menu's pages and the footer pages, and every link opens", async ({
  page,
  request,
}) => {
  await page.goto("/");
  await page.getByRole("contentinfo").getByRole("link", { name: "Sitemap" }).click();

  await expect(page).toHaveURL("/sitemap");
  await expect(page.getByRole("heading", { level: 1, name: "Sitemap" })).toBeVisible();
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { level: 2, name: "Eligibility" })).toBeVisible();
  await expect(main.getByRole("link", { name: "The five stages" })).toBeVisible();
  await expect(main.getByRole("link", { name: "Privacy policy" })).toBeVisible();

  // No dead links: each one answers with a page, not a 404. Visible links only: after a client navigation Next
  // keeps the previous page (here the home page) hidden in the DOM.
  const hrefs = await main
    .locator("a:visible")
    .evaluateAll((links) =>
      [...new Set(links.map((link) => link.getAttribute("href") ?? ""))].filter((href) =>
        href.startsWith("/"),
      ),
    );
  expect(hrefs.length).toBeGreaterThan(20);
  for (const href of hrefs) {
    const response = await request.get(href);
    expect(response.status(), href).toBe(200);
  }
});

test("the first Tab shows a skip link that moves focus past the navbar", async ({ page }) => {
  for (const path of ["/", "/login"]) {
    await page.goto(path);
    const skip = page.getByRole("link", { name: "Skip to main content" });
    await page.keyboard.press("Tab");
    await expect(skip).toBeFocused();
    await expect(skip).toBeVisible();

    await page.keyboard.press("Enter");
    await expect(page.getByRole("main")).toBeFocused();
    await expect(skip).not.toBeInViewport();
  }
});
