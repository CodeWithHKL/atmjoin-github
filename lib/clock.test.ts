import { describe, expect, it } from "vitest";
import {
  dateOnlyToString,
  fromMalaysiaDateTime,
  malaysiaNow,
  malaysiaToday,
  toMalaysiaDateTime,
} from "@/lib/clock";

describe("malaysiaToday", () => {
  it("rolls to the next day after 16:00 UTC (midnight in Malaysia)", () => {
    expect(malaysiaToday(() => new Date("2027-03-31T15:59:00Z"))).toBe("2027-03-31");
    expect(malaysiaToday(() => new Date("2027-03-31T16:00:00Z"))).toBe("2027-04-01");
  });
});

describe("malaysiaNow", () => {
  it("is Malaysia wall-clock time to the minute", () => {
    expect(malaysiaNow(() => new Date("2027-03-31T15:59:30Z"))).toBe("2027-03-31T23:59");
    expect(malaysiaNow(() => new Date("2027-03-31T16:00:00Z"))).toBe("2027-04-01T00:00");
  });
});

describe("Malaysia date-time conversion", () => {
  it("round-trips a wall-clock time", () => {
    expect(toMalaysiaDateTime(fromMalaysiaDateTime("2027-01-05T09:30"))).toBe("2027-01-05T09:30");
    expect(toMalaysiaDateTime(fromMalaysiaDateTime("2027-03-31T23:59", "end"))).toBe("2027-03-31T23:59");
  });
  it("treats a close time as the end of its minute", () => {
    expect(fromMalaysiaDateTime("2027-03-31T23:59", "end").toISOString()).toBe("2027-03-31T15:59:59.999Z");
    expect(fromMalaysiaDateTime("2027-01-05T00:00").toISOString()).toBe("2027-01-04T16:00:00.000Z");
  });
});

describe("dateOnlyToString", () => {
  it("formats a date-only DB value", () => {
    expect(dateOnlyToString(new Date("2027-01-05"))).toBe("2027-01-05");
  });
});
