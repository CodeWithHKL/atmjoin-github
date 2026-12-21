import type { ApplicationStatus, IntakeStatus, ResultOutcome, Stage } from "@/generated/prisma/enums";

export const STAGE_ORDER: readonly Stage[] = ["VERIFICATION", "APTITUDE", "MEDICAL", "PHYSICAL", "INTERVIEW"];

/** Every stage accepts result entry. */
export const ENTRY_STAGES: readonly Stage[] = STAGE_ORDER;

/**
 * Stages that can be finalized. Finalizing the last stage runs final selection, which is
 * a separate action, so it is not in this list.
 */
export const FINALIZE_STAGES: readonly Stage[] = ["VERIFICATION", "APTITUDE", "MEDICAL", "PHYSICAL"];

export function previousStage(stage: Stage): Stage | null {
  const index = STAGE_ORDER.indexOf(stage);
  return index > 0 ? STAGE_ORDER[index - 1] : null;
}

export function nextStage(stage: Stage): Stage | null {
  const index = STAGE_ORDER.indexOf(stage);
  return index < STAGE_ORDER.length - 1 ? STAGE_ORDER[index + 1] : null;
}

/**
 * Stages finalize strictly in order, so an intake's current stage is the first one that is
 * not finalized. FINISHED once all five are (final selection has run).
 */
export type IntakeCurrentStage = Stage | "FINISHED";

export function currentIntakeStage(stages: readonly { stage: Stage; finalizedAt: Date | null }[]): IntakeCurrentStage {
  const finalized = new Set(stages.filter((row) => row.finalizedAt !== null).map((row) => row.stage));
  return STAGE_ORDER.find((stage) => !finalized.has(stage)) ?? "FINISHED";
}

export type StageProgressState = "DONE" | "CURRENT" | "UPCOMING";

/** Only a published intake has a current stage: a draft has not started and a completed one is past it. */
export function stageProgressState(
  stage: Stage,
  stages: readonly { stage: Stage; finalizedAt: Date | null }[],
  intakeStatus: IntakeStatus,
): StageProgressState {
  if (stages.some((row) => row.stage === stage && row.finalizedAt !== null)) return "DONE";
  return intakeStatus === "PUBLISHED" && currentIntakeStage(stages) === stage ? "CURRENT" : "UPCOMING";
}

export interface StageApplicantFacts {
  id: string;
  status: ApplicationStatus;
  currentStage: Stage;
  outcome: ResultOutcome;
}

/** Only in-progress applicants sitting at this stage count. Rejected and withdrawn are excluded. */
function applicantsAtStage(applicants: readonly StageApplicantFacts[], stage: Stage): StageApplicantFacts[] {
  return applicants.filter((applicant) => applicant.status === "IN_PROGRESS" && applicant.currentStage === stage);
}

/**
 * Applicants per outcome at a stage. Once finalized, its applicants have moved on or been rejected, so everyone
 * with a decided result is counted, except withdrawn applicants.
 */
export function countStageOutcomes(
  applicants: readonly StageApplicantFacts[],
  stage: Stage,
  finalized: boolean,
): Record<ResultOutcome, number> {
  const counted = finalized
    ? applicants.filter(
        (applicant) =>
          applicant.status !== "WITHDRAWN" && (applicant.outcome === "PASSED" || applicant.outcome === "FAILED"),
      )
    : applicantsAtStage(applicants, stage);
  const counts: Record<ResultOutcome, number> = { PENDING: 0, PASSED: 0, FAILED: 0, FLAGGED: 0 };
  for (const applicant of counted) counts[applicant.outcome] += 1;
  return counts;
}

export type FinalizeBlocker =
  | { code: "ALREADY_FINALIZED" }
  | { code: "PREVIOUS_STAGE_NOT_FINALIZED" }
  // Verification only: late applicants must not be able to arrive at a locked stage.
  | { code: "INTAKE_STILL_OPEN" }
  | { code: "PENDING_RESULTS"; count: number }
  | { code: "FLAGGED_RESULTS"; count: number };

export interface FinalizeGateInput {
  stage: Stage;
  stageFinalized: boolean;
  /** Null for the first stage. */
  previousStageFinalized: boolean | null;
  /** Malaysia YYYY-MM-DDTHH:mm, inclusive: the intake still accepts applications at this minute. */
  closesAt: string;
  now: string;
  applicants: readonly StageApplicantFacts[];
}

export function checkFinalizeGate(input: FinalizeGateInput): FinalizeBlocker[] {
  const blockers: FinalizeBlocker[] = [];

  if (input.stageFinalized) blockers.push({ code: "ALREADY_FINALIZED" });
  if (input.previousStageFinalized === false) blockers.push({ code: "PREVIOUS_STAGE_NOT_FINALIZED" });
  if (input.stage === "VERIFICATION" && input.now <= input.closesAt) blockers.push({ code: "INTAKE_STILL_OPEN" });

  const atStage = applicantsAtStage(input.applicants, input.stage);
  const pending = atStage.filter((applicant) => applicant.outcome === "PENDING").length;
  const flagged = atStage.filter((applicant) => applicant.outcome === "FLAGGED").length;
  if (pending > 0) blockers.push({ code: "PENDING_RESULTS", count: pending });
  if (flagged > 0) blockers.push({ code: "FLAGGED_RESULTS", count: flagged });

  return blockers;
}

export interface FinalizePlan {
  /** Move to the next stage. */
  advance: string[];
  /** Become REJECTED at this stage. */
  reject: string[];
}

/** Assumes the gate passed, so every applicant at the stage is PASSED or FAILED. */
export function planFinalize(applicants: readonly StageApplicantFacts[], stage: Stage): FinalizePlan {
  const atStage = applicantsAtStage(applicants, stage);
  return {
    advance: atStage.filter((applicant) => applicant.outcome === "PASSED").map((applicant) => applicant.id),
    reject: atStage.filter((applicant) => applicant.outcome === "FAILED").map((applicant) => applicant.id),
  };
}

export type ResultTransitionError = "REMARK_REQUIRED" | "NO_CHANGE";

/**
 * Setting a flag needs a reason, and so does resolving one: both leave an audit trail
 * a reviewer can follow. Re-entering the same outcome is a no-op, not a write.
 */
export function checkResultTransition(
  from: ResultOutcome,
  to: ResultOutcome,
  remark: string | null,
  options: { measurementsChanged?: boolean } = {},
): ResultTransitionError | null {
  const hasRemark = remark !== null && remark.trim().length > 0;
  // A corrected score is a real change even when the derived outcome stays the same.
  if (from === to && to !== "FLAGGED" && !options.measurementsChanged) return "NO_CHANGE";
  if (to === "FLAGGED" && !hasRemark) return "REMARK_REQUIRED";
  if (from === "FLAGGED" && to !== "FLAGGED" && !hasRemark) return "REMARK_REQUIRED";
  return null;
}

/** What an applicant may see for a stage: PENDING and FLAGGED both read as "in review". */
export type ApplicantStageStatus = "UPCOMING" | "IN_REVIEW" | "PASSED" | "FAILED";

export function applicantStageStatus(input: {
  stageFinalized: boolean;
  outcome: ResultOutcome | null;
}): ApplicantStageStatus {
  if (input.outcome === null) return "UPCOMING";
  // Results only become visible once the recruiter finalizes the stage for everyone.
  if (!input.stageFinalized) return "IN_REVIEW";
  if (input.outcome === "PASSED") return "PASSED";
  if (input.outcome === "FAILED") return "FAILED";
  return "IN_REVIEW";
}
