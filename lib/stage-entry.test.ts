import { describe, expect, it } from "vitest";
import { buildStageEntry, type EntryCriteria } from "@/lib/stage-entry";
import { enterResultSchema } from "@/lib/validation/stage";

const criteria: EntryCriteria = {
  aptitudePassScore: 50,
  medical: { minHeightCm: 160, bmiMin: 18.5, bmiMax: 27 },
  benchmark: { maxRunSeconds: 780, minPushUps: 30, minSitUps: 30 },
};
const parse = (input: unknown) => enterResultSchema.parse(input);

describe("buildStageEntry", () => {
  it("takes the recruiter's decision for Verification", () => {
    expect(buildStageEntry(parse({ applicationId: "a", stage: "VERIFICATION", outcome: "FAILED" }), criteria)).toEqual({
      outcome: "FAILED",
      measurements: {},
    });
  });
  it("derives Aptitude from the pass score", () => {
    expect(buildStageEntry(parse({ applicationId: "a", stage: "APTITUDE", score: 49 }), criteria).outcome).toBe("FAILED");
    expect(buildStageEntry(parse({ applicationId: "a", stage: "APTITUDE", score: 50 }), criteria)).toEqual({
      outcome: "PASSED",
      measurements: { aptitudeScore: 50 },
    });
  });
  it("derives Medical from height, BMI and the doctor's verdict", () => {
    const entry = { applicationId: "a", stage: "MEDICAL", heightCm: 170, weightKg: 70, fitForService: true };
    expect(buildStageEntry(parse(entry), criteria).outcome).toBe("PASSED");
    expect(buildStageEntry(parse({ ...entry, fitForService: false }), criteria).outcome).toBe("FAILED");
    expect(buildStageEntry(parse({ ...entry, weightKg: 95 }), criteria).outcome).toBe("FAILED");
  });
  it("derives Physical from the benchmark", () => {
    const entry = { applicationId: "a", stage: "PHYSICAL", runSeconds: 700, pushUps: 35, sitUps: 35 };
    expect(buildStageEntry(parse(entry), criteria).outcome).toBe("PASSED");
    expect(buildStageEntry(parse({ ...entry, runSeconds: 800 }), criteria).outcome).toBe("FAILED");
  });
  it("records the panel's decision and score for Interview", () => {
    const entry = { applicationId: "a", stage: "INTERVIEW", score: 82, outcome: "PASSED" };
    expect(buildStageEntry(parse(entry), criteria)).toEqual({ outcome: "PASSED", measurements: { interviewScore: 82 } });
  });
});

describe("enterResultSchema", () => {
  it("rejects a zero run time, out-of-range scores and a derived outcome sent by the caller", () => {
    expect(enterResultSchema.safeParse({ applicationId: "a", stage: "PHYSICAL", runSeconds: 0, pushUps: 1, sitUps: 1 }).success).toBe(false);
    expect(enterResultSchema.safeParse({ applicationId: "a", stage: "APTITUDE", score: 101 }).success).toBe(false);
    expect(enterResultSchema.safeParse({ applicationId: "a", stage: "INTERVIEW", score: 50, outcome: "FLAGGED" }).success).toBe(false);
    // Extra keys such as an outcome on a derived stage are stripped, never trusted.
    const stripped = parse({ applicationId: "a", stage: "APTITUDE", score: 10, outcome: "PASSED" });
    expect("outcome" in stripped).toBe(false);
  });
});
