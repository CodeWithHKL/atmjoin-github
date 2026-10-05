import { describe, expect, it } from "vitest";
import { currentMalaysiaYear, parseYearSelection, yearParam, yearRange } from "@/lib/year-selection";

describe("parseYearSelection", () => {
  it("defaults to the current year", () => {
    expect(parseYearSelection(undefined, 2026)).toBe(2026);
    expect(parseYearSelection("", 2026)).toBe(2026);
  });
  it("takes a year or all", () => {
    expect(parseYearSelection("2025", 2026)).toBe(2025);
    expect(parseYearSelection("all", 2026)).toBe("all");
    expect(parseYearSelection(["2024", "2025"], 2026)).toBe(2024);
  });
  it("falls back to the current year for junk and out-of-range values", () => {
    for (const junk of ["abc", "20", "20266", "1999", "2101", "2026-01", "-2026"]) {
      expect(parseYearSelection(junk, 2026)).toBe(2026);
    }
  });
});

describe("yearParam", () => {
  it("is empty for the current year only", () => {
    expect(yearParam(2026, 2026)).toBe("");
    expect(yearParam(2025, 2026)).toBe("2025");
    expect(yearParam("all", 2026)).toBe("all");
  });
});

describe("yearRange", () => {
  it("runs from 1 January to the next 1 January in Malaysia time", () => {
    const range = yearRange(2026);
    expect(range.start.toISOString()).toBe("2025-12-31T16:00:00.000Z");
    expect(range.end.toISOString()).toBe("2026-12-31T16:00:00.000Z");
  });
  it("puts 23:30 on 31 December in the old year and midnight in the new one", () => {
    const lateDecember = new Date("2026-12-31T15:30:00Z");
    const midnight = new Date("2026-12-31T16:00:00Z");
    expect(lateDecember >= yearRange(2026).start && lateDecember < yearRange(2026).end).toBe(true);
    expect(midnight < yearRange(2026).end).toBe(false);
    expect(midnight >= yearRange(2027).start).toBe(true);
  });
  it("covers every intake for all years", () => {
    const range = yearRange("all");
    expect(new Date("2000-01-01") >= range.start && new Date("2099-12-31") < range.end).toBe(true);
  });
});

describe("currentMalaysiaYear", () => {
  it("rolls over at midnight in Malaysia, not in UTC", () => {
    expect(currentMalaysiaYear(() => new Date("2026-12-31T15:59:00Z"))).toBe(2026);
    expect(currentMalaysiaYear(() => new Date("2026-12-31T16:00:00Z"))).toBe(2027);
  });
});
