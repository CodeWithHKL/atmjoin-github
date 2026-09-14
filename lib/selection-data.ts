import type { Prisma } from "@/generated/prisma/client";
import { toMalaysiaDateTime } from "@/lib/clock";
import { waitlistDepth } from "@/lib/config";
import { checkFinalizeGate, type FinalizeBlocker } from "@/lib/pipeline";
import {
  computeFinalSelection,
  selectionFingerprint,
  type Candidate,
  type ScoredDecision,
} from "@/lib/selection";
import { loadStageFacts } from "@/lib/stage-data";

type Client = Pick<Prisma.TransactionClient, "application" | "intake" | "intakeStage">;

export type SelectionEvaluation =
  | { blockers: FinalizeBlocker[] }
  | { blockers: []; decisions: ScoredDecision[]; fingerprint: string };

/**
 * Checks the Interview finalize gate and, if it passes, computes the proposed selection.
 * The preview and the confirming transaction both call this, so what the recruiter saw
 * is exactly what gets recomputed and compared.
 */
export async function evaluateFinalSelection(client: Client, intakeId: string, now: string): Promise<SelectionEvaluation> {
  const intake = await client.intake.findUniqueOrThrow({
    where: { id: intakeId },
    select: {
      track: true,
      quota: true,
      closesAt: true,
      weightAcademic: true,
      weightAptitude: true,
      weightPhysical: true,
      weightInterview: true,
      benchmarks: true,
      stages: { select: { stage: true, finalizedAt: true } },
    },
  });

  const finalized = (stage: string) => intake.stages.some((row) => row.stage === stage && row.finalizedAt !== null);
  const facts = await loadStageFacts(client, intakeId, "INTERVIEW");
  const blockers = checkFinalizeGate({
    stage: "INTERVIEW",
    stageFinalized: finalized("INTERVIEW"),
    previousStageFinalized: finalized("PHYSICAL"),
    closesAt: toMalaysiaDateTime(intake.closesAt),
    now,
    applicants: facts,
  });
  if (blockers.length > 0) return { blockers };

  const rows = await client.application.findMany({
    where: { intakeId, status: "IN_PROGRESS", currentStage: "INTERVIEW" },
    select: {
      id: true,
      orderNo: true,
      cgpaAtApply: true,
      applicant: { select: { gender: true } },
      results: {
        select: {
          stage: true,
          outcome: true,
          aptitudeScore: true,
          runSeconds: true,
          pushUps: true,
          sitUps: true,
          interviewScore: true,
        },
      },
    },
  });

  const earlierStages = ["VERIFICATION", "APTITUDE", "MEDICAL", "PHYSICAL"] as const;
  const candidates: Candidate[] = rows.map((row) => {
    const result = (stage: string) => row.results.find((candidate) => candidate.stage === stage);
    const physical = result("PHYSICAL");
    const benchmark = intake.benchmarks.find((candidate) => candidate.gender === row.applicant.gender);
    if (!benchmark) throw new Error("Intake is missing a benchmark for the applicant's gender");
    return {
      id: row.id,
      orderNo: row.orderNo,
      cgpa: row.cgpaAtApply ? row.cgpaAtApply.toNumber() : null,
      aptitudeScore: result("APTITUDE")?.aptitudeScore ?? null,
      physical:
        physical && physical.runSeconds !== null && physical.pushUps !== null && physical.sitUps !== null
          ? { runSeconds: physical.runSeconds, pushUps: physical.pushUps, sitUps: physical.sitUps }
          : null,
      interviewScore: result("INTERVIEW")?.interviewScore ?? null,
      interviewPassed: result("INTERVIEW")?.outcome === "PASSED",
      passedEarlierStages: earlierStages.every((stage) => result(stage)?.outcome === "PASSED"),
      benchmark,
    };
  });

  const decisions = computeFinalSelection(candidates, {
    track: intake.track,
    weights: {
      academic: intake.weightAcademic,
      aptitude: intake.weightAptitude,
      physical: intake.weightPhysical,
      interview: intake.weightInterview,
    },
    quota: intake.quota,
    waitlistDepth: waitlistDepth(intake.quota),
  });
  return { blockers: [], decisions, fingerprint: selectionFingerprint(decisions) };
}
