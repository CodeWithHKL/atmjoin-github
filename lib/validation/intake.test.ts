import { describe, expect, it } from "vitest";
import { intakeInputSchema } from "@/lib/validation/intake";

const valid = {
  title: "Army Officer Cadet Intake 2027",
  track: "OFFICER",
  quota: 20,
  opensAt: "2027-01-05T00:00",
  closesAt: "2027-03-31T23:59",
  location: "Kuala Lumpur",
  weights: { academic: 30, aptitude: 25, physical: 20, interview: 25 },
  ageMin: 18,
  ageMax: 30,
  minEducation: "DEGREE",
  minCgpa: 2.5,
  aptitudePassScore: 50,
  minHeightCm: 160,
  bmiMin: 18.5,
  bmiMax: 27,
  benchmarks: {
    MALE: { maxRunSeconds: 780, minPushUps: 30, minSitUps: 30 },
    FEMALE: { maxRunSeconds: 900, minPushUps: 15, minSitUps: 25 },
  },
};

const failingPaths = (input: unknown) => {
  const result = intakeInputSchema.safeParse(input);
  return result.success ? [] : result.error.issues.map((issue) => issue.path.join("."));
};

describe("intakeInputSchema", () => {
  it("accepts a valid officer intake", () => {
    expect(intakeInputSchema.safeParse(valid).success).toBe(true);
  });
  it("rejects weights that do not sum to 100", () => {
    expect(failingPaths({ ...valid, weights: { ...valid.weights, interview: 20 } })).toContain("weights");
  });
  it("rejects a zero run benchmark", () => {
    const bad = { ...valid, benchmarks: { ...valid.benchmarks, MALE: { ...valid.benchmarks.MALE, maxRunSeconds: 0 } } };
    expect(failingPaths(bad)).toContain("benchmarks.MALE.maxRunSeconds");
  });
  it("applies the per-track education rule", () => {
    expect(failingPaths({ ...valid, minEducation: "SPM" })).toContain("minEducation");
    expect(failingPaths({ ...valid, minCgpa: null })).toContain("minCgpa");
    const enlistment = { ...valid, track: "ENLISTMENT", minEducation: "SPM", minCgpa: null };
    expect(intakeInputSchema.safeParse(enlistment).success).toBe(true);
    expect(failingPaths({ ...enlistment, minCgpa: 2.5 })).toContain("minCgpa");
  });
  it("rejects close times that are not after the open time", () => {
    expect(failingPaths({ ...valid, closesAt: "2026-12-31T23:59" })).toContain("closesAt");
    expect(failingPaths({ ...valid, closesAt: valid.opensAt })).toContain("closesAt");
  });
  it("rejects a date without a time", () => {
    expect(failingPaths({ ...valid, opensAt: "2027-01-05" })).toContain("opensAt");
  });
});
