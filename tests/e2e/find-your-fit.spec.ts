import { expect, test, type Page } from "@playwright/test";

// Public page, no account. Matching intakes depend on the dev data, so only the section's presence is checked.

const next = (page: Page) => page.locator("form button[type=submit]").click();

async function type(page: Page, label: RegExp, value: string) {
  await page.getByLabel(label).fill(value);
  await next(page);
}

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
  // An invalid age shows an error
  await type(page, /Age in years/, "0");
  await expect(page.getByText("Enter your age in whole years")).toBeVisible();
  await type(page, /Age in years/, "22");
  await answer(page, ["Degree"]);
  // A degree adds the CGPA question, so there are eight
  await expect(page.getByText("Question 3 of 8")).toBeVisible();
  await type(page, /CGPA \(/, "3.20");
  await answer(page, [/Use a professional skill/, "At sea, on ships"]);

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
  await expect(page.getByRole("heading", { name: "Open intakes that fit your answers" })).toBeVisible();
  await expect(page.getByRole("link", { name: "See all intakes" })).toHaveAttribute("href", "/careers/intakes");
  await expect(page.getByRole("link", { name: "Explore the Navy" })).toHaveAttribute("href", "/branches/navy");
  await expect(page.getByRole("link", { name: "Specialist", exact: true })).toHaveAttribute(
    "href",
    "/eligibility/specialist",
  );

  // Start again clears the answers
  await page.getByRole("button", { name: "Start again" }).click();
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.getByLabel(/Age in years/)).toHaveValue("");
});

test("someone no track fits is told why, and Back keeps earlier answers", async ({ page }) => {
  await page.goto("/find-your-fit");
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await type(page, /Age in years/, "28");
  await answer(page, ["SPM"]);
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
