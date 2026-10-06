import { beforeEach, describe, expect, it } from "vitest";
import { signUpApplicant } from "@/app/actions/applicant-signup";
import { prisma } from "@/lib/db";
import { resetDatabase } from "./helpers";

beforeEach(async () => {
  await resetDatabase();
});

function form(values: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
}

const password = "a-long-enough-password";

describe("applicant signup", () => {
  it("creates the account when the two passwords match", async () => {
    const result = await signUpApplicant(form({ email: "new@test.local", password, confirmPassword: password }));
    expect(result).toEqual({ ok: true });
    expect(await prisma.user.count({ where: { email: "new@test.local" } })).toBe(1);
  });

  it("refuses a mismatch, creates nothing, and says why", async () => {
    const result = await signUpApplicant(
      form({ email: "new@test.local", password, confirmPassword: `${password}!` }),
    );
    expect(result).toEqual({ ok: false, error: "mismatch" });
    expect(await prisma.user.count()).toBe(0);
  });

  it("refuses a missing confirmation, as a form that skipped the field would send", async () => {
    const result = await signUpApplicant(form({ email: "new@test.local", password }));
    expect(result.ok).toBe(false);
    expect(await prisma.user.count()).toBe(0);
  });

  it("keeps the other rules: a short password and a taken email", async () => {
    expect(
      await signUpApplicant(form({ email: "a@test.local", password: "short", confirmPassword: "short" })),
    ).toEqual({ ok: false, error: "invalid" });
    await signUpApplicant(form({ email: "taken@test.local", password, confirmPassword: password }));
    expect(
      await signUpApplicant(form({ email: "taken@test.local", password, confirmPassword: password })),
    ).toEqual({ ok: false, error: "email_taken" });
  });
});
