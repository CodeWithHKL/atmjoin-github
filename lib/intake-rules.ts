import type { IntakeStatus } from "@/generated/prisma/enums";

export type IntakeVisibility = "OPEN" | "UPCOMING" | "CLOSED";

/** Dates are YYYY-MM-DD, so plain string comparison is chronological. */
export function intakeVisibility(opensOn: string, closesOn: string, today: string): IntakeVisibility {
  if (today < opensOn) return "UPCOMING";
  if (today > closesOn) return "CLOSED";
  return "OPEN";
}

/** "Open" = PUBLISHED and today within the open and close dates, inclusive. */
export function isIntakeOpen(
  intake: { status: IntakeStatus; opensOn: string; closesOn: string },
  today: string,
): boolean {
  return intake.status === "PUBLISHED" && intakeVisibility(intake.opensOn, intake.closesOn, today) === "OPEN";
}

export function dateRangesOverlap(
  a: { opensOn: string; closesOn: string },
  b: { opensOn: string; closesOn: string },
): boolean {
  return a.opensOn <= b.closesOn && b.opensOn <= a.closesOn;
}

/** Track and criteria are frozen once any application exists. */
export const CRITERIA_FIELDS = [
  "track",
  "weights",
  "ageMin",
  "ageMax",
  "minEducation",
  "minCgpa",
  "aptitudePassScore",
  "minHeightCm",
  "bmiMin",
  "bmiMax",
  "benchmarks",
] as const;

export type IntakeEditError =
  | "COMPLETED"
  | "CRITERIA_LOCKED"
  | "OPEN_DATE_LOCKED"
  | "CLOSE_EXTENSION_LOCKED"
  | "CLOSE_BEFORE_OPEN";

export interface IntakeEditState {
  status: IntakeStatus;
  applicationCount: number;
  verificationFinalized: boolean;
  opensOn: string;
  closesOn: string;
}

/**
 * changedFields are names of top-level input fields that differ from the stored intake.
 * Before any application exists everything is editable (except on COMPLETED intakes).
 * After, only non-criteria fields and closesOn may change, and closesOn may not be
 * extended once Verification is finalized.
 */
export function checkIntakeEdit(
  state: IntakeEditState,
  changedFields: readonly string[],
  next: { opensOn: string; closesOn: string },
): IntakeEditError | null {
  if (state.status === "COMPLETED") return "COMPLETED";
  if (next.closesOn < next.opensOn) return "CLOSE_BEFORE_OPEN";
  if (state.applicationCount === 0) return null;

  if (changedFields.some((field) => (CRITERIA_FIELDS as readonly string[]).includes(field))) {
    return "CRITERIA_LOCKED";
  }
  if (changedFields.includes("opensOn")) return "OPEN_DATE_LOCKED";
  if (state.verificationFinalized && next.closesOn > state.closesOn) return "CLOSE_EXTENSION_LOCKED";
  return null;
}

/** Only an intake with no applications may be deleted, and only while still a draft. */
export function canDeleteIntake(state: { status: IntakeStatus; applicationCount: number }): boolean {
  return state.status === "DRAFT" && state.applicationCount === 0;
}

/** COMPLETED only after final selection has run, i.e. the Interview stage is finalized. */
export function canCompleteIntake(state: { status: IntakeStatus; interviewFinalized: boolean }): boolean {
  return state.status === "PUBLISHED" && state.interviewFinalized;
}
