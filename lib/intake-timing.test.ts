import { describe, expect, it } from "vitest";
import { intakeTiming } from "./intake-timing";

describe("intakeTiming", () => {
  it("counts calendar days until opening", () => {
    expect(intakeTiming("2026-11-01T09:00", "2026-11-30T17:00", "2026-10-25T23:30")).toEqual({
      kind: "opens_in",
      days: 7,
    });
  });
  it("treats the open minute as open", () => {
    expect(intakeTiming("2026-10-25T09:00", "2026-11-30T17:00", "2026-10-25T09:00")).toEqual({
      kind: "closes_in",
      days: 36,
    });
  });
  it("closes at the close time, inclusive", () => {
    const opens = "2026-10-01T00:00";
    const closes = "2026-10-25T17:00";
    expect(intakeTiming(opens, closes, "2026-10-25T08:00")).toEqual({ kind: "closes_today" });
    expect(intakeTiming(opens, closes, "2026-10-25T17:00")).toEqual({ kind: "closes_today" });
    expect(intakeTiming(opens, closes, "2026-10-25T17:01")).toEqual({ kind: "closed" });
  });
  it("crosses month and year ends", () => {
    expect(intakeTiming("2026-12-20T00:00", "2027-01-31T23:59", "2026-12-30T12:00")).toEqual({
      kind: "closes_in",
      days: 32,
    });
  });
});
