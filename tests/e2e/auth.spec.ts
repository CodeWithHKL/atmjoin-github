import { expect, test } from "@playwright/test";
import { confirmDialog } from "./helpers";

// Demo password is set in prisma/seed.ts (fake data).
const DEMO_PASSWORD = process.env.DEMO_PASSWORD ?? "";
const uniqueEmail = () => `e2e.${Date.now()}@example.test`;

test("a visitor can sign up, is logged in, and can log out", async ({ page }) => {
  await page.goto("/signup");
  await page.getByLabel("Email").fill(uniqueEmail());
  await page.getByLabel("Password", { exact: true }).fill("a-long-enough-password");
  await page.getByLabel("Confirm password").fill("a-long-enough-password");
  await page.getByRole("button", { name: "Create account" }).click();

  await expect(page).toHaveURL("/profile");
  await page.getByRole("button", { name: "Account menu" }).click();
  await page.getByRole("button", { name: "Logout" }).click();
  // Asks first; cancelling keeps the session
  await expect(page.getByRole("dialog").getByText("Log out?")).toBeVisible();
  await page.getByRole("dialog").getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await expect(page.getByRole("link", { name: "Apply Now" })).toHaveCount(0);
  await page.getByRole("button", { name: "Account menu" }).click();
  await page.getByRole("button", { name: "Logout" }).click();
  await confirmDialog(page, "Log out");
  await expect(page.getByRole("link", { name: "Apply Now" })).toBeVisible();
});

test("a wrong password shows one generic error", async ({ page }) => {
  await page.goto("/login");
  // An address of its own: failures count against the email, and the demo account must not get rate limited
  await page.getByLabel("Email").fill(uniqueEmail());
  await page.getByLabel("Password", { exact: true }).fill("definitely-wrong-password");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("wrong");
  await expect(page).toHaveURL(/\/login/);
});

test("a short password is refused at signup", async ({ page }) => {
  await page.goto("/signup");
  await page.getByLabel("Email").fill(uniqueEmail());
  await page.getByLabel("Password", { exact: true }).fill("short");
  await page.getByLabel("Confirm password").fill("short");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL(/\/signup/);
});

test("the demo applicant can log in", async ({ page }) => {
  test.skip(!DEMO_PASSWORD, "Set DEMO_PASSWORD to the seed password to run this");
  await page.goto("/login");
  await page.getByLabel("Email").fill("applicant@demo.atmjoin.test");
  await page.getByLabel("Password", { exact: true }).fill(DEMO_PASSWORD);
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL("/applications");
  await expect(page.getByRole("button", { name: "Account menu" })).toBeVisible();
});

test("signup asks for the password twice and refuses a mismatch", async ({ page }) => {
  const email = uniqueEmail();
  await page.goto("/signup");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill("a-long-enough-password");
  await page.getByLabel("Confirm password").fill("a-different-password!!");
  await page.getByRole("button", { name: "Create account" }).click();

  // Nothing is sent: the person stays on the form with the reason under the second field
  await expect(page.getByText("The two passwords do not match.")).toBeVisible();
  await expect(page.getByLabel("Confirm password")).toHaveAttribute("aria-invalid", "true");
  await expect(page).toHaveURL(/\/signup$/);

  // Fixing the confirmation clears the message, and the account is then created and signed in
  await page.getByLabel("Confirm password").fill("a-long-enough-password");
  await expect(page.getByText("The two passwords do not match.")).toHaveCount(0);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL("/profile");
});

test("login and signup sit on a full-page poster in a glass card, and only signup repeats the password", async ({
  page,
}) => {
  await page.goto("/login");
  await expect(page.locator(".auth-glass")).toBeVisible();
  await expect(page.locator('img[src*="signup-bg"]')).toBeVisible();
  await expect(page.getByLabel("Confirm password")).toHaveCount(0);

  await page.goto("/signup");
  await expect(page.locator(".auth-glass")).toBeVisible();
  await expect(page.locator('img[src*="signup-bg"]')).toBeVisible();
  await expect(page.getByLabel("Password", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Confirm password")).toBeVisible();
});

test("signup shows how strong the password is, as advice only", async ({ page }) => {
  await page.goto("/signup");
  const meter = page.getByTestId("password-strength");
  await expect(meter).toHaveCount(0);

  // A common password is called weak, with the reason in words
  await page.getByLabel("Password", { exact: true }).fill("password123");
  await expect(meter).toContainText("Password strength: Weak");
  await expect(meter).toContainText(/common|guess|easy/i);

  // A long unusual passphrase is strong
  await page.getByLabel("Password", { exact: true }).fill("cobalt-lantern-meadow-quartz-17");
  await expect(meter).toContainText("Password strength: Strong");

  // Clearing the field hides it again
  await page.getByLabel("Password", { exact: true }).fill("");
  await expect(meter).toHaveCount(0);
});

test("a weak password of enough length is still accepted: the meter only advises", async ({ page }) => {
  await page.goto("/signup");
  await page.getByLabel("Email").fill(uniqueEmail());
  await page.getByLabel("Password", { exact: true }).fill("password123");
  await page.getByLabel("Confirm password").fill("password123");
  await expect(page.getByTestId("password-strength")).toContainText("Weak");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL("/profile");
});

test("the login page has no strength meter", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Password", { exact: true }).fill("password123");
  await expect(page.getByTestId("password-strength")).toHaveCount(0);
});

test("the eye button shows and hides the password on both pages", async ({ page }) => {
  for (const path of ["/login", "/signup"]) {
    await page.goto(path);
    const field = page.getByLabel("Password", { exact: true });
    await field.fill("a-long-enough-password");
    await expect(field).toHaveAttribute("type", "password");

    await page.getByRole("button", { name: "Show password" }).first().click();
    await expect(field).toHaveAttribute("type", "text");
    await expect(field).toHaveValue("a-long-enough-password");

    await page.getByRole("button", { name: "Hide password" }).first().click();
    await expect(field).toHaveAttribute("type", "password");
  }
});

test("the confirm password field has its own eye button", async ({ page }) => {
  await page.goto("/signup");
  const confirm = page.getByLabel("Confirm password");
  await page.getByRole("button", { name: "Show password" }).nth(1).click();
  await expect(confirm).toHaveAttribute("type", "text");
  // The first field is untouched
  await expect(page.getByLabel("Password", { exact: true })).toHaveAttribute("type", "password");
});

// The card follows the site theme: frosted white with dark ink in light, dark glass with white ink in dark
test("the glass card is light in the light theme, dark in the dark theme, and follows the device in system", async ({
  page,
}) => {
  const cardLook = async () =>
    page.locator(".auth-glass").evaluate((card) => {
      const heading = card.querySelector("h1");
      return { ink: getComputedStyle(heading as Element).color, tint: getComputedStyle(card).backgroundColor };
    });
  // "rgb(r, g, b)" or "rgba(r, g, b, a)" to its red channel
  const red = (colour: string) => Number(colour.match(/\d+/)?.[0]);

  for (const [theme, scheme, light] of [
    ["light", "dark", true],
    ["dark", "light", false],
    ["system", "light", true],
    ["system", "dark", false],
  ] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    await page.addInitScript((value) => localStorage.setItem("theme", value), theme);
    await page.goto("/login");
    const look = await cardLook();
    // Dark ink on a light tint, or white ink on a dark tint
    expect(red(look.ink) < 128, `${theme}/${scheme} ink`).toBe(light);
    expect(red(look.tint) > 128, `${theme}/${scheme} tint`).toBe(light);
  }
});

test("login and signup keep the navbar, drop the footer and link only to each other", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByRole("contentinfo")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Profile (log in)" })).toHaveCount(0);
  await page.getByRole("banner").getByRole("link", { name: "Apply Now" }).click();

  await expect(page).toHaveURL("/signup");
  await expect(page.getByRole("contentinfo")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Apply Now" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Profile (log in)" })).toHaveCount(0);
  await page.getByRole("banner").getByRole("link", { name: "Log in" }).click();
  await expect(page).toHaveURL("/login");
});
