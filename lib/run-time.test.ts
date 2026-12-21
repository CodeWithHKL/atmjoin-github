import { describe, expect, it } from "vitest";
import { formatRunTime, parseRunTime } from "@/lib/run-time";

describe("run time", () => {
  it("reads minutes and seconds, and writes them back the same way", () => {
    for (const [typed, seconds] of [["13:00", 780], ["9:05", 545], ["0:01", 1], ["120:00", 7200]] as const) {
      expect(parseRunTime(typed)).toBe(seconds);
      expect(formatRunTime(seconds)).toBe(typed);
    }
    expect(parseRunTime(" 13:15 ")).toBe(795);
  });

  it("refuses anything that is not clearly minutes and seconds", () => {
    for (const typed of ["", "13", "780", "13:5", "13:60", "13.30", "-1:00", "13:00:00", "abc"]) {
      expect(parseRunTime(typed)).toBeNaN();
    }
  });
});
