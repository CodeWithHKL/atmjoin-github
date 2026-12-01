import { expect, test } from "@playwright/test";

test("a story card on the home page opens that person's own story page", async ({ page }) => {
  await page.goto("/");
  await page
    .locator('a[href="/life-in-atm/stories/ariana"]')
    .filter({ visible: true })
    .first()
    .click();

  await expect(page).toHaveURL("/life-in-atm/stories/ariana");
  await expect(page.getByRole("heading", { level: 1, name: "Ariana" })).toBeVisible();
  // Placeholder people: the page must say so
  await expect(page.getByText("Sample story.")).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Why I joined" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "More Army stories" })).toBeVisible();
});

test("every story card on the stories page links to a page that exists", async ({
  page,
  request,
}) => {
  await page.goto("/life-in-atm/stories");
  const hrefs = await page
    .getByRole("main")
    .locator('a:visible[href^="/life-in-atm/stories/"]')
    .evaluateAll((links) => [...new Set(links.map((link) => link.getAttribute("href") ?? ""))]);
  expect(hrefs.length).toBe(12);
  for (const href of hrefs) {
    const response = await request.get(href);
    expect(response.status(), href).toBe(200);
  }
  expect((await request.get("/life-in-atm/stories/nobody")).status()).toBe(404);
});
