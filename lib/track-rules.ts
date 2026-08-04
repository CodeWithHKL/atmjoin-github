import { EducationLevel, Track } from "@/generated/prisma/enums";

export interface TrackEducationRule {
  /** Education levels an intake of this track may set as its minimum. */
  allowedMinimums: readonly EducationLevel[];
  requiresCgpa: boolean;
}

function assertNever(value: never): never {
  throw new Error(`Unhandled track: ${String(value)}`);
}

// Exhaustive on purpose: adding a Track value must fail to compile until handled here.
export function trackEducationRule(track: Track): TrackEducationRule {
  switch (track) {
    case "OFFICER":
    // PROPOSED: specialist follows officer rules (degree + minimum CGPA).
    case "SPECIALIST":
      return { allowedMinimums: [EducationLevel.DEGREE], requiresCgpa: true };
    case "ENLISTMENT":
      return { allowedMinimums: [EducationLevel.SPM, EducationLevel.DIPLOMA], requiresCgpa: false };
    default:
      return assertNever(track);
  }
}

const EDUCATION_RANK: Record<EducationLevel, number> = { SPM: 1, DIPLOMA: 2, DEGREE: 3 };

export function meetsEducation(held: EducationLevel, required: EducationLevel): boolean {
  return EDUCATION_RANK[held] >= EDUCATION_RANK[required];
}
