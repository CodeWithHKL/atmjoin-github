import type { ResultOutcome } from "@/generated/prisma/enums";
import {
  deriveAptitude,
  deriveMedical,
  derivePhysical,
  type MedicalLimits,
  type PhysicalBenchmarkLimits,
} from "@/lib/outcome";
import type { EnterResultInput } from "@/lib/validation/stage";

/** Measurement columns of StageResult, by the name used in the database. */
export interface Measurements {
  aptitudeScore?: number;
  heightCm?: number;
  weightKg?: number;
  fitForService?: boolean;
  doctorNote?: string | null;
  runSeconds?: number;
  pushUps?: number;
  sitUps?: number;
  interviewScore?: number;
}

export interface EntryCriteria {
  aptitudePassScore: number;
  medical: MedicalLimits;
  /** The benchmark for the applicant's gender. */
  benchmark: PhysicalBenchmarkLimits;
}

export interface BuiltEntry {
  outcome: ResultOutcome;
  measurements: Measurements;
}

function assertNever(value: never): never {
  throw new Error(`Unhandled stage entry: ${JSON.stringify(value)}`);
}

/** Turns validated input into the outcome and measurement columns to store. */
export function buildStageEntry(entry: EnterResultInput, criteria: EntryCriteria): BuiltEntry {
  switch (entry.stage) {
    case "VERIFICATION":
      return { outcome: entry.outcome, measurements: {} };
    case "APTITUDE":
      return {
        outcome: deriveAptitude(entry.score, criteria.aptitudePassScore).outcome,
        measurements: { aptitudeScore: entry.score },
      };
    case "MEDICAL":
      return {
        outcome: deriveMedical(
          { heightCm: entry.heightCm, weightKg: entry.weightKg, fitForService: entry.fitForService },
          criteria.medical,
        ).outcome,
        measurements: {
          heightCm: entry.heightCm,
          weightKg: entry.weightKg,
          fitForService: entry.fitForService,
          doctorNote: entry.doctorNote ?? null,
        },
      };
    case "PHYSICAL":
      return {
        outcome: derivePhysical(
          { runSeconds: entry.runSeconds, pushUps: entry.pushUps, sitUps: entry.sitUps },
          criteria.benchmark,
        ).outcome,
        measurements: { runSeconds: entry.runSeconds, pushUps: entry.pushUps, sitUps: entry.sitUps },
      };
    case "INTERVIEW":
      // The panel decides; the score feeds final selection.
      return { outcome: entry.outcome, measurements: { interviewScore: entry.score } };
    default:
      return assertNever(entry);
  }
}
