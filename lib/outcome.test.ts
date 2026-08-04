import { describe, expect, it } from "vitest";
import { bmi, deriveAptitude, deriveMedical, derivePhysical } from "@/lib/outcome";

describe("deriveAptitude", () => {
  it("passes at the pass score and fails below it", () => {
    expect(deriveAptitude(50, 50)).toEqual({ outcome: "PASSED", reasons: [] });
    expect(deriveAptitude(49, 50)).toEqual({ outcome: "FAILED", reasons: ["BELOW_PASS_SCORE"] });
  });
});

describe("bmi", () => {
  it("is kg over metres squared", () => {
    expect(bmi(170, 72.25)).toBeCloseTo(25, 5);
  });
});

describe("deriveMedical", () => {
  const limits = { minHeightCm: 160, bmiMin: 18.5, bmiMax: 27 };
  const fit = { heightCm: 170, weightKg: 70, fitForService: true };

  it("passes inside every limit", () => {
    expect(deriveMedical(fit, limits)).toEqual({ outcome: "PASSED", reasons: [] });
  });
  it("treats the height and BMI limits as inclusive", () => {
    expect(deriveMedical({ ...fit, heightCm: 160, weightKg: 18.5 * 1.6 * 1.6 }, limits).outcome).toBe("PASSED");
    expect(deriveMedical({ ...fit, heightCm: 200, weightKg: 27 * 2 * 2 }, limits).outcome).toBe("PASSED");
  });
  it("fails each limit separately and reports all reasons", () => {
    expect(deriveMedical({ ...fit, heightCm: 159, weightKg: 55 }, limits).reasons).toEqual(["HEIGHT_BELOW_MINIMUM"]);
    expect(deriveMedical({ ...fit, weightKg: 50 }, limits).reasons).toEqual(["BMI_OUT_OF_RANGE"]);
    expect(deriveMedical({ ...fit, weightKg: 90 }, limits).reasons).toEqual(["BMI_OUT_OF_RANGE"]);
    expect(deriveMedical({ ...fit, fitForService: false }, limits).reasons).toEqual(["NOT_FIT"]);
    expect(deriveMedical({ heightCm: 150, weightKg: 40, fitForService: false }, limits).reasons).toEqual([
      "HEIGHT_BELOW_MINIMUM",
      "BMI_OUT_OF_RANGE",
      "NOT_FIT",
    ]);
  });
});

describe("derivePhysical", () => {
  const male = { maxRunSeconds: 780, minPushUps: 30, minSitUps: 30 };

  it("passes when all three benchmarks are met, including exactly on the line", () => {
    expect(derivePhysical({ runSeconds: 780, pushUps: 30, sitUps: 30 }, male).outcome).toBe("PASSED");
  });
  it("fails on any single benchmark", () => {
    expect(derivePhysical({ runSeconds: 781, pushUps: 40, sitUps: 40 }, male).reasons).toEqual(["RUN_TOO_SLOW"]);
    expect(derivePhysical({ runSeconds: 700, pushUps: 29, sitUps: 40 }, male).reasons).toEqual([
      "PUSH_UPS_BELOW_MINIMUM",
    ]);
    expect(derivePhysical({ runSeconds: 700, pushUps: 40, sitUps: 29 }, male).reasons).toEqual([
      "SIT_UPS_BELOW_MINIMUM",
    ]);
  });
  it("applies the benchmark it is given, so gender-specific limits are the caller's choice", () => {
    const female = { maxRunSeconds: 900, minPushUps: 15, minSitUps: 25 };
    const facts = { runSeconds: 850, pushUps: 20, sitUps: 26 };
    expect(derivePhysical(facts, female).outcome).toBe("PASSED");
    expect(derivePhysical(facts, male).outcome).toBe("FAILED");
  });
});
