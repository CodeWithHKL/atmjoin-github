import type { Gender } from "@/generated/prisma/enums";
import { toMalaysiaDateTime } from "@/lib/clock";
import type { IntakeInput } from "@/lib/validation/intake";

interface DecimalLike {
  toNumber(): number;
}

export interface StoredIntake {
  title: string;
  track: IntakeInput["track"];
  quota: number;
  opensAt: Date;
  closesAt: Date;
  location: string;
  weightAcademic: number;
  weightAptitude: number;
  weightPhysical: number;
  weightInterview: number;
  ageMin: number;
  ageMax: number;
  minEducation: IntakeInput["minEducation"];
  minCgpa: DecimalLike | null;
  aptitudePassScore: number;
  minHeightCm: number;
  bmiMin: DecimalLike;
  bmiMax: DecimalLike;
  benchmarks: { gender: Gender; maxRunSeconds: number; minPushUps: number; minSitUps: number }[];
}

/** Stored row to the same shape as the validated input, so the two can be diffed. */
export function storedIntakeToInput(row: StoredIntake): IntakeInput {
  const benchmark = (gender: Gender) => {
    const found = row.benchmarks.find((candidate) => candidate.gender === gender);
    if (!found) throw new Error(`Intake is missing the ${gender} benchmark`);
    return { maxRunSeconds: found.maxRunSeconds, minPushUps: found.minPushUps, minSitUps: found.minSitUps };
  };
  return {
    title: row.title,
    track: row.track,
    quota: row.quota,
    opensAt: toMalaysiaDateTime(row.opensAt),
    closesAt: toMalaysiaDateTime(row.closesAt),
    location: row.location,
    weights: {
      academic: row.weightAcademic,
      aptitude: row.weightAptitude,
      physical: row.weightPhysical,
      interview: row.weightInterview,
    },
    ageMin: row.ageMin,
    ageMax: row.ageMax,
    minEducation: row.minEducation,
    minCgpa: row.minCgpa ? row.minCgpa.toNumber() : null,
    aptitudePassScore: row.aptitudePassScore,
    minHeightCm: row.minHeightCm,
    bmiMin: row.bmiMin.toNumber(),
    bmiMax: row.bmiMax.toNumber(),
    benchmarks: { MALE: benchmark("MALE"), FEMALE: benchmark("FEMALE") },
  };
}

function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (value && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, inner]) => `${JSON.stringify(key)}:${canonical(inner)}`);
    return `{${entries.join(",")}}`;
  }
  return JSON.stringify(value);
}

/** Top-level field names whose values differ. Names only, never values. */
export function changedFields<T extends Record<string, unknown>>(before: T, after: T): string[] {
  return (Object.keys(after) as string[]).filter((key) => canonical(before[key]) !== canonical(after[key]));
}
