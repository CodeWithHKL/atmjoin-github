import { beforeEach, describe, expect, it } from "vitest";
import { LOGIN_RATE_LIMIT } from "@/lib/config";
import { prisma } from "@/lib/db";
import { isLoginBlocked, recordLoginAttempt } from "@/lib/rate-limit";
import { resetDatabase } from "./helpers";

beforeEach(async () => {
  await resetDatabase();
});

describe("login rate limiter", () => {
  it("blocks an email after the maximum number of recent failures", async () => {
    for (let attempt = 1; attempt < LOGIN_RATE_LIMIT.maxFailures; attempt += 1) {
      await recordLoginAttempt("a@test.local", false);
      expect(await isLoginBlocked("a@test.local")).toBe(false);
    }
    await recordLoginAttempt("a@test.local", false);
    expect(await isLoginBlocked("a@test.local")).toBe(true);
  });

  it("keeps each email separate and ignores successful attempts", async () => {
    for (let attempt = 0; attempt < LOGIN_RATE_LIMIT.maxFailures; attempt += 1) {
      await recordLoginAttempt("a@test.local", false);
      await recordLoginAttempt("b@test.local", true);
    }
    expect(await isLoginBlocked("a@test.local")).toBe(true);
    expect(await isLoginBlocked("b@test.local")).toBe(false);
    expect(await isLoginBlocked("c@test.local")).toBe(false);
  });

  it("forgets failures older than the window", async () => {
    const old = new Date(Date.now() - (LOGIN_RATE_LIMIT.windowMinutes + 1) * 60_000);
    await prisma.loginAttempt.createMany({
      data: Array.from({ length: LOGIN_RATE_LIMIT.maxFailures }, () => ({ key: "a@test.local", success: false, at: old })),
    });
    expect(await isLoginBlocked("a@test.local")).toBe(false);
  });
});
