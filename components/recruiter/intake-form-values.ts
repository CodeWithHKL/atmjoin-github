import type { EducationLevel, RequirementItem, Track } from "@/generated/prisma/enums";
import { addDays } from "@/lib/clock";
import { ALL_REQUIREMENT_ITEMS, type RequirementRule } from "@/lib/requirements";
import { formatRunTime } from "@/lib/run-time";
import { defaultMaxAge } from "@/lib/track-rules";
import type { IntakeInput } from "@/lib/validation/intake";

// Every input is kept as the text typed, and turned into numbers only when the form is submitted
export interface FormValues {
  title: string;
  track: Track;
  quota: string;
  opensAt: string;
  closesAt: string;
  location: string;
  weightAcademic: string;
  weightAptitude: string;
  weightPhysical: string;
  weightInterview: string;
  ageMin: string;
  ageMax: string;
  minEducation: EducationLevel;
  minCgpa: string;
  aptitudePassScore: string;
  minHeightCm: string;
  bmiMin: string;
  bmiMax: string;
  /** Run times are "minutes:seconds". */
  maleRun: string;
  malePushUps: string;
  maleSitUps: string;
  femaleRun: string;
  femalePushUps: string;
  femaleSitUps: string;
}

const str = (value: number | null) => (value === null ? "" : String(value));

export function toFormValues(input: IntakeInput): FormValues {
  return {
    title: input.title,
    track: input.track,
    quota: str(input.quota),
    opensAt: input.opensAt,
    closesAt: input.closesAt,
    location: input.location,
    weightAcademic: str(input.weights.academic),
    weightAptitude: str(input.weights.aptitude),
    weightPhysical: str(input.weights.physical),
    weightInterview: str(input.weights.interview),
    ageMin: str(input.ageMin),
    ageMax: str(input.ageMax),
    minEducation: input.minEducation,
    minCgpa: str(input.minCgpa),
    aptitudePassScore: str(input.aptitudePassScore),
    minHeightCm: str(input.minHeightCm),
    bmiMin: str(input.bmiMin),
    bmiMax: str(input.bmiMax),
    maleRun: formatRunTime(input.benchmarks.MALE.maxRunSeconds),
    malePushUps: str(input.benchmarks.MALE.minPushUps),
    maleSitUps: str(input.benchmarks.MALE.minSitUps),
    femaleRun: formatRunTime(input.benchmarks.FEMALE.maxRunSeconds),
    femalePushUps: str(input.benchmarks.FEMALE.minPushUps),
    femaleSitUps: str(input.benchmarks.FEMALE.minSitUps),
  };
}

// PROPOSED starting values for a new intake; every one is editable
export function defaultIntakeInput(today: string): IntakeInput {
  return {
    title: "",
    track: "OFFICER",
    quota: 50,
    opensAt: `${today}T00:00`,
    closesAt: `${addDays(today, 30)}T23:59`,
    location: "",
    weights: { academic: 30, aptitude: 25, physical: 20, interview: 25 },
    ageMin: 18,
    ageMax: defaultMaxAge("OFFICER"),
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
}

export type RequirementLevel = "NONE" | "OPTIONAL" | "REQUIRED";
export type RequirementLevels = Record<RequirementItem, RequirementLevel>;

/** Every catalogue item gets a level, so the form shows a choice for each. */
export function toRequirementLevels(rules: readonly RequirementRule[]): RequirementLevels {
  const levels = Object.fromEntries(ALL_REQUIREMENT_ITEMS.map((item) => [item, "NONE"])) as RequirementLevels;
  for (const rule of rules) levels[rule.item] = rule.required ? "REQUIRED" : "OPTIONAL";
  return levels;
}

export function toRequirementRules(levels: RequirementLevels): RequirementRule[] {
  return ALL_REQUIREMENT_ITEMS.flatMap((item) =>
    levels[item] === "NONE" ? [] : [{ item, required: levels[item] === "REQUIRED" }],
  );
}
