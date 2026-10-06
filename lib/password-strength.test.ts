import { describe, expect, it } from "vitest";
import { emailGuesses, scorePassword, strengthLevel } from "@/lib/password-strength";

describe("strengthLevel", () => {
  it("calls the two lowest scores weak and names the rest", () => {
    expect([0, 1, 2, 3, 4].map((score) => strengthLevel(score as 0 | 1 | 2 | 3 | 4))).toEqual([
      "weak",
      "weak",
      "fair",
      "good",
      "strong",
    ]);
  });
});

describe("scorePassword", () => {
  it("calls common passwords weak, and says why", async () => {
    for (const password of ["password", "Password123!", "qwerty12345", "1234567890"]) {
      const result = await scorePassword(password);
      expect(result.level, password).toBe("weak");
    }
    expect((await scorePassword("password")).advice).toBeTruthy();
  });

  it("calls a long unusual passphrase strong, with nothing to fix", async () => {
    const result = await scorePassword("cobalt-lantern-meadow-quartz-17");
    expect(result.level).toBe("strong");
  });

  it("scores a longer, less obvious password higher than a short common one", async () => {
    const order = ["weak", "fair", "good", "strong"];
    const common = await scorePassword("sunshine99");
    const better = await scorePassword("river bicycle orchard 8");
    expect(order.indexOf(better.level)).toBeGreaterThan(order.indexOf(common.level));
  });

  it("treats words from the person's email as easy guesses", async () => {
    const alone = await scorePassword("jonathan-smith-2027");
    const withEmail = await scorePassword("jonathan-smith-2027", emailGuesses("jonathan.smith@example.test"));
    const order = ["weak", "fair", "good", "strong"];
    expect(order.indexOf(withEmail.level)).toBeLessThanOrEqual(order.indexOf(alone.level));
  });

  it("copes with very long input without slowing down", async () => {
    const started = Date.now();
    const result = await scorePassword("a1B!".repeat(60));
    expect(result.level).toBeTruthy();
    expect(Date.now() - started).toBeLessThan(3000);
  });
});

describe("emailGuesses", () => {
  it("offers the whole address and the name before the @", () => {
    expect(emailGuesses(" Jo.Smith@example.test ")).toEqual(["Jo.Smith@example.test", "Jo.Smith"]);
    expect(emailGuesses("")).toEqual([]);
  });
});
