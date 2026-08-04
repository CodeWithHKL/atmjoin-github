import type { EducationLevel, Track } from "@/generated/prisma/enums";
import { meetsEducation, trackEducationRule } from "@/lib/track-rules";

export interface ApplicantFacts {
  /** YYYY-MM-DD. Taken from the profile field, never parsed from the IC number. */
  dateOfBirth: string;
  citizenMalaysian: boolean;
  education: EducationLevel;
  cgpa: number | null;
}

export interface EligibilityCriteria {
  track: Track;
  ageMin: number;
  ageMax: number;
  minEducation: EducationLevel;
  minCgpa: number | null;
}

export type EligibilityFailure = "NOT_CITIZEN" | "TOO_YOUNG" | "TOO_OLD" | "EDUCATION" | "CGPA";

export interface EligibilityResult {
  eligible: boolean;
  failures: EligibilityFailure[];
}

/** Whole years between dateOfBirth and onDate (both YYYY-MM-DD). */
export function ageOn(dateOfBirth: string, onDate: string): number {
  const [by, bm, bd] = dateOfBirth.split("-").map(Number);
  const [ty, tm, td] = onDate.split("-").map(Number);
  const hadBirthday = tm > bm || (tm === bm && td >= bd);
  return ty - by - (hadBirthday ? 0 : 1);
}

// PROPOSED: age is measured on the application date, not the intake close date.
export function checkEligibility(
  applicant: ApplicantFacts,
  criteria: EligibilityCriteria,
  onDate: string,
): EligibilityResult {
  const failures: EligibilityFailure[] = [];

  if (!applicant.citizenMalaysian) failures.push("NOT_CITIZEN");

  const age = ageOn(applicant.dateOfBirth, onDate);
  if (age < criteria.ageMin) failures.push("TOO_YOUNG");
  if (age > criteria.ageMax) failures.push("TOO_OLD");

  if (!meetsEducation(applicant.education, criteria.minEducation)) failures.push("EDUCATION");

  if (trackEducationRule(criteria.track).requiresCgpa) {
    const minimum = criteria.minCgpa ?? 0;
    if (applicant.cgpa === null || applicant.cgpa < minimum) failures.push("CGPA");
  }

  return { eligible: failures.length === 0, failures };
}
