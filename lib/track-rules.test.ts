import { describe, expect, it } from "vitest";
import { defaultMaxAge, trackEducationRule } from "./track-rules";

describe("track rules", () => {
  it("proposes a different default maximum age per track", () => {
    expect(defaultMaxAge("OFFICER")).toBe(30);
    expect(defaultMaxAge("ENLISTMENT")).toBe(25);
    expect(defaultMaxAge("SPECIALIST")).toBe(35);
  });

  it("uses a CGPA for officer and specialist, never for enlistment", () => {
    expect(trackEducationRule("OFFICER").requiresCgpa).toBe(true);
    expect(trackEducationRule("SPECIALIST").requiresCgpa).toBe(true);
    expect(trackEducationRule("ENLISTMENT").requiresCgpa).toBe(false);
    expect(trackEducationRule("ENLISTMENT").allowedMinimums).toEqual(["SPM", "DIPLOMA"]);
  });
});
