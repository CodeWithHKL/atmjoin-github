import type { IntakeStatus } from "@/generated/prisma/enums";

export type IntakeVisibility = "OPEN" | "UPCOMING" | "CLOSED";

/** Times are Malaysia YYYY-MM-DDTHH:mm, so plain string comparison is chronological. */
export function intakeVisibility(opensAt: string, closesAt: string, now: string): IntakeVisibility {
  if (now < opensAt) return "UPCOMING";
  if (now > closesAt) return "CLOSED";
  return "OPEN";
}

/** "Open" = PUBLISHED and now within the open and close times, inclusive. */
export function isIntakeOpen(
  intake: { status: IntakeStatus; opensAt: string; closesAt: string },
  now: string,
): boolean {
  return intake.status === "PUBLISHED" && intakeVisibility(intake.opensAt, intake.closesAt, now) === "OPEN";
}

export function dateRangesOverlap(
  a: { opensAt: string; closesAt: string },
  b: { opensAt: string; closesAt: string },
): boolean {
  return a.opensAt <= b.closesAt && b.opensAt <= a.closesAt;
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
  | "CANCELLED"
  | "CRITERIA_LOCKED"
  | "OPEN_DATE_LOCKED"
  | "CLOSE_EXTENSION_LOCKED"
  | "CLOSE_BEFORE_OPEN";

export interface IntakeEditState {
  status: IntakeStatus;
  applicationCount: number;
  verificationFinalized: boolean;
  opensAt: string;
  closesAt: string;
}

/**
 * changedFields are names of top-level input fields that differ from the stored intake.
 * Before any application exists everything is editable (except on COMPLETED intakes).
 * After, only non-criteria fields and closesAt may change, and closesAt may not be
 * extended once Verification is finalized.
 */
export function checkIntakeEdit(
  state: IntakeEditState,
  changedFields: readonly string[],
  next: { opensAt: string; closesAt: string },
): IntakeEditError | null {
  if (state.status === "COMPLETED") return "COMPLETED";
  if (state.status === "CANCELLED") return "CANCELLED";
  if (next.closesAt <= next.opensAt) return "CLOSE_BEFORE_OPEN";
  if (state.applicationCount === 0) return null;

  if (changedFields.some((field) => (CRITERIA_FIELDS as readonly string[]).includes(field))) {
    return "CRITERIA_LOCKED";
  }
  if (changedFields.includes("opensAt")) return "OPEN_DATE_LOCKED";
  if (state.verificationFinalized && next.closesAt > state.closesAt) return "CLOSE_EXTENSION_LOCKED";
  return null;
}

export type LockReason = "COMPLETED" | "CANCELLED" | "APPLICATIONS";

export interface IntakeFieldLocks {
  /** Why track, criteria, weights and benchmarks are frozen, or null when they can change. */
  criteria: LockReason | null;
  /** Why the open time is frozen, or null. */
  opensAt: LockReason | null;
  /** Every other field is frozen too (completed intake). */
  all: boolean;
  /** The close time still moves, but only earlier. */
  closeCanOnlyShorten: boolean;
}

/** What the edit form should show as locked. Mirrors checkIntakeEdit, which stays the server's authority. */
export function intakeFieldLocks(
  state: Pick<IntakeEditState, "status" | "applicationCount" | "verificationFinalized">,
): IntakeFieldLocks {
  const completed = state.status === "COMPLETED";
  const cancelled = state.status === "CANCELLED";
  const ended = completed || cancelled;
  const reason: LockReason | null = completed
    ? "COMPLETED"
    : cancelled
      ? "CANCELLED"
      : state.applicationCount > 0
        ? "APPLICATIONS"
        : null;
  return {
    criteria: reason,
    opensAt: reason,
    all: ended,
    closeCanOnlyShorten: !ended && state.applicationCount > 0 && state.verificationFinalized,
  };
}

export const NO_FIELD_LOCKS: IntakeFieldLocks = {
  criteria: null,
  opensAt: null,
  all: false,
  closeCanOnlyShorten: false,
};

/** Only an intake with no applications may be deleted, and only while still a draft. */
export function canDeleteIntake(state: { status: IntakeStatus; applicationCount: number }): boolean {
  return state.status === "DRAFT" && state.applicationCount === 0;
}

/** COMPLETED only after final selection has run, i.e. the Interview stage is finalized. */
export function canCompleteIntake(state: { status: IntakeStatus; interviewFinalized: boolean }): boolean {
  return state.status === "PUBLISHED" && state.interviewFinalized;
}

/**
 * A published intake can be cancelled until final selection has run. After that offers exist and the
 * intake is wound down with Complete instead, so nobody is withdrawn from a place they were given.
 * A draft with no applications is deleted, not cancelled.
 */
export function canCancelIntake(state: { status: IntakeStatus; interviewFinalized: boolean }): boolean {
  return state.status === "PUBLISHED" && !state.interviewFinalized;
}
