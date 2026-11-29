import { expect, test, type Page } from "@playwright/test";

// Public page, no account. The open-intake count depends on the dev data, so only its presence is checked.

const next = (page: Page) => page.locator("form button[type=submit]").click();

async function answer(page: Page, labels: (string | RegExp)[]) {
  for (const label of labels) {
    await page.getByLabel(label).check();
    await next(page);
  }
}

test("a graduate who likes the sea is matched to the Navy and shown where to go next", async ({ page }) => {
  await page.goto("/find-your-fit");
  await expect(page.getByRole("heading", { name: "Find your fit" })).toBeVisible();
  await expect(page.getByText("Your answers stay on this device")).toBeVisible();
  await page.getByRole("button", { name: "Start", exact: true }).click();

  // Next stays off until something is picked
  await expect(page.locator("form button[type=submit]")).toBeDisabled();
  await answer(page, ["18 to 25", "Degree"]);
  // A degree adds the CGPA question, so there are eight
  await expect(page.getByText("Question 3 of 8")).toBeVisible();
  await answer(page, ["2.50 or above", /Use a professional skill/, "At sea, on ships"]);

  // Up to two interests: a third option is locked until one is unticked
  await page.getByLabel("Ships and the sea").check();
  await page.getByLabel("Engineering and machines").check();
  await expect(page.getByLabel("Aviation and flying")).toBeDisabled();
  await next(page);
  await answer(page, ["Fine with weeks at sea", "A tight crew in close quarters"]);

  await expect(page.getByRole("heading", { name: "Navy, Specialist" })).toBeFocused();
  await expect(page.getByRole("img", { name: "Navy emblem" })).toBeVisible();
  await expect(page.getByRole("img", { name: "Navy: 100% match" })).toBeVisible();
  await expect(page.getByText("It is not your chance of being selected")).toBeVisible();
  await expect(page.getByText(/Navy Specialist intakes? (is|are) open/)).toBeVisible();
  await expect(page.getByRole("link", { name: "Explore the Navy" })).toHaveAttribute("href", "/branches/navy");
  await expect(page.getByRole("link", { name: "Specialist", exact: true })).toHaveAttribute(
    "href",
    "/eligibility/specialist",
  );

  // Start again clears the answers
  await page.getByRole("button", { name: "Start again" }).click();
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByLabel("18 to 25")).not.toBeChecked();
});

test("someone no track fits is told why, and Back keeps earlier answers", async ({ page }) => {
  await page.goto("/find-your-fit");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await answer(page, ["26 to 30", "SPM"]);
  // Without a degree there is no CGPA question
  await expect(page.getByText("Question 3 of 7")).toBeVisible();
  await page.getByRole("button", { name: "Back" }).click();
  await expect(page.getByLabel("SPM")).toBeChecked();
  await next(page);
  await answer(page, [/Start hands-on/, "On land, outdoors and in the field", "Outdoor and survival skills"]);
  await answer(page, ["Fine with days at a field camp", "A large team on the ground"]);

  await expect(page.getByRole("heading", { name: "Army", exact: true })).toBeVisible();
  await expect(page.getByText("None of the tracks fits your answers yet")).toBeVisible();
  await expect(page.getByText("You are over this track's usual age limit")).toBeVisible();
  await expect(page.getByText("Needs a degree").first()).toBeVisible();
});
