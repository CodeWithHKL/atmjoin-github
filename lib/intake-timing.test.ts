import { describe, expect, it } from "vitest";
import { intakeTiming } from "./intake-timing";

describe("intakeTiming", () => {
  it("counts days until opening", () => {
    expect(intakeTiming("2026-11-01", "2026-11-30", "2026-10-25")).toEqual({
      kind: "opens_in",
      days: 7,
    });
  });
  it("treats the open day as open", () => {
    expect(intakeTiming("2026-10-25", "2026-11-30", "2026-10-25")).toEqual({
      kind: "closes_in",
      days: 36,
    });
  });
  it("closes at the end of the close date, inclusive", () => {
    expect(intakeTiming("2026-10-01", "2026-10-25", "2026-10-25")).toEqual({
      kind: "closes_today",
    });
    expect(intakeTiming("2026-10-01", "2026-10-25", "2026-10-26")).toEqual({ kind: "closed" });
  });
  it("crosses month and year ends", () => {
    expect(intakeTiming("2026-12-20", "2027-01-31", "2026-12-30")).toEqual({
      kind: "closes_in",
      days: 32,
    });
  });
});
