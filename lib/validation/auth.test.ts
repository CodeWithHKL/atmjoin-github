import { describe, expect, it } from "vitest";
import { PASSWORD_MIN_LENGTH } from "@/lib/config";
import { applicantSignupSchema } from "@/lib/validation/auth";

const password = "a".repeat(PASSWORD_MIN_LENGTH);
const signup = (overrides: Record<string, unknown> = {}) =>
  applicantSignupSchema.safeParse({ email: "Person@Example.test", password, confirmPassword: password, ...overrides });

describe("applicantSignupSchema", () => {
  it("accepts a matching pair and tidies the email", () => {
    const parsed = signup();
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.email).toBe("person@example.test");
  });

  it("rejects a confirmation that differs, on the confirmation field", () => {
    const parsed = signup({ confirmPassword: `${password}x` });
    expect(parsed.success).toBe(false);
    if (!parsed.success) expect(parsed.error.issues.map((issue) => issue.path[0])).toEqual(["confirmPassword"]);
  });

  it("rejects a missing confirmation", () => {
    expect(signup({ confirmPassword: undefined }).success).toBe(false);
    expect(signup({ confirmPassword: "" }).success).toBe(false);
  });

  it("still enforces the minimum length and a valid email", () => {
    expect(signup({ password: "short", confirmPassword: "short" }).success).toBe(false);
    expect(signup({ email: "not-an-email" }).success).toBe(false);
  });
});
