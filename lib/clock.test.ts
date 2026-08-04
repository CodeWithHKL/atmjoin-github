import { describe, expect, it } from "vitest";
import { dateOnlyToString, malaysiaToday } from "@/lib/clock";

describe("malaysiaToday", () => {
  it("rolls to the next day after 16:00 UTC (midnight in Malaysia)", () => {
    expect(malaysiaToday(() => new Date("2027-03-31T15:59:00Z"))).toBe("2027-03-31");
    expect(malaysiaToday(() => new Date("2027-03-31T16:00:00Z"))).toBe("2027-04-01");
  });
});

describe("dateOnlyToString", () => {
  it("formats a date-only DB value", () => {
    expect(dateOnlyToString(new Date("2027-01-05"))).toBe("2027-01-05");
  });
});
