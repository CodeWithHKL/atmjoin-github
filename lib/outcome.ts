import type { ResultOutcome } from "@/generated/prisma/enums";

export type Decided = Extract<ResultOutcome, "PASSED" | "FAILED">;

export interface Derived<Reason extends string> {
  outcome: Decided;
  /** Why it failed; empty when passed. For recruiters only, never shown to applicants. */
  reasons: Reason[];
}

function derived<Reason extends string>(reasons: Reason[]): Derived<Reason> {
  return { outcome: reasons.length === 0 ? "PASSED" : "FAILED", reasons };
}

// ---- Aptitude -------------------------------------------------------------

export function deriveAptitude(score: number, passScore: number): Derived<"BELOW_PASS_SCORE"> {
  return derived(score < passScore ? ["BELOW_PASS_SCORE"] : []);
}

// ---- Medical --------------------------------------------------------------

/** Body-mass index, kg / m^2, unrounded so limits are compared exactly. */
export function bmi(heightCm: number, weightKg: number): number {
  const metres = heightCm / 100;
  return weightKg / (metres * metres);
}

export interface MedicalFacts {
  heightCm: number;
  weightKg: number;
  /** The doctor's overall verdict. */
  fitForService: boolean;
}

export interface MedicalLimits {
  minHeightCm: number;
  bmiMin: number;
  bmiMax: number;
}

export type MedicalFailure = "HEIGHT_BELOW_MINIMUM" | "BMI_OUT_OF_RANGE" | "NOT_FIT";

// Limits are inclusive at both ends.
export function deriveMedical(facts: MedicalFacts, limits: MedicalLimits): Derived<MedicalFailure> {
  const reasons: MedicalFailure[] = [];
  if (facts.heightCm < limits.minHeightCm) reasons.push("HEIGHT_BELOW_MINIMUM");
  const index = bmi(facts.heightCm, facts.weightKg);
  if (index < limits.bmiMin || index > limits.bmiMax) reasons.push("BMI_OUT_OF_RANGE");
  if (!facts.fitForService) reasons.push("NOT_FIT");
  return derived(reasons);
}

// ---- Physical -------------------------------------------------------------

export interface PhysicalFacts {
  runSeconds: number;
  pushUps: number;
  sitUps: number;
}

export interface PhysicalBenchmarkLimits {
  /** The 2.4 km run must be finished within this time. */
  maxRunSeconds: number;
  minPushUps: number;
  minSitUps: number;
}

export type PhysicalFailure = "RUN_TOO_SLOW" | "PUSH_UPS_BELOW_MINIMUM" | "SIT_UPS_BELOW_MINIMUM";

// Must meet all three benchmarks. The benchmark is chosen by the applicant's gender.
export function derivePhysical(facts: PhysicalFacts, benchmark: PhysicalBenchmarkLimits): Derived<PhysicalFailure> {
  const reasons: PhysicalFailure[] = [];
  if (facts.runSeconds > benchmark.maxRunSeconds) reasons.push("RUN_TOO_SLOW");
  if (facts.pushUps < benchmark.minPushUps) reasons.push("PUSH_UPS_BELOW_MINIMUM");
  if (facts.sitUps < benchmark.minSitUps) reasons.push("SIT_UPS_BELOW_MINIMUM");
  return derived(reasons);
}
