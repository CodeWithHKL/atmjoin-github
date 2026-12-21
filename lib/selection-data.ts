import type { Prisma } from "@/generated/prisma/client";
import { toMalaysiaDateTime } from "@/lib/clock";
import { checkFinalizeGate, type FinalizeBlocker } from "@/lib/pipeline";
import {
  computeFinalSelection,
  selectionFingerprint,
  type Candidate,
  type ScoredDecision,
  type SelectionRules,
} from "@/lib/selection";
import { loadStageFacts } from "@/lib/stage-data";

type Client = Pick<Prisma.TransactionClient, "application" | "intake" | "intakeStage">;

export type SelectionEvaluation =
  | { blockers: FinalizeBlocker[] }
  | { blockers: []; decisions: ScoredDecision[]; fingerprint: string };

const RULE_FIELDS = {
  track: true,
  quota: true,
  weightAcademic: true,
  weightAptitude: true,
  weightPhysical: true,
  weightInterview: true,
  benchmarks: true,
} satisfies Prisma.IntakeSelect;

type RuleIntake = Prisma.IntakeGetPayload<{ select: typeof RULE_FIELDS }>;

function selectionRules(intake: RuleIntake): SelectionRules {
  return {
    track: intake.track,
    weights: {
      academic: intake.weightAcademic,
      aptitude: intake.weightAptitude,
      physical: intake.weightPhysical,
      interview: intake.weightInterview,
    },
    quota: intake.quota,
  };
}

/**
 * Checks the Interview finalize gate and, if it passes, computes the proposed selection.
 * The preview and the confirming transaction both call this, so what the recruiter saw
 * is exactly what gets recomputed and compared.
 */
export async function evaluateFinalSelection(client: Client, intakeId: string, now: string): Promise<SelectionEvaluation> {
  const intake = await client.intake.findUniqueOrThrow({
    where: { id: intakeId },
    select: { ...RULE_FIELDS, closesAt: true, stages: { select: { stage: true, finalizedAt: true } } },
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

  const candidates = await loadCandidates(
    client,
    { intakeId, status: "IN_PROGRESS", currentStage: "INTERVIEW" },
    intake.benchmarks,
  );
  const decisions = computeFinalSelection(candidates, selectionRules(intake));
  return { blockers: [], decisions, fingerprint: selectionFingerprint(decisions) };
}

/**
 * Total points of selected applications, by application id. Points are not stored, but their inputs are locked
 * after selection, so recomputing them gives the confirmed values.
 */
export async function selectedPoints(
  client: Client,
  intakeId: string,
  applicationIds: string[],
): Promise<Map<string, number>> {
  const intake = await client.intake.findUniqueOrThrow({ where: { id: intakeId }, select: RULE_FIELDS });
  const candidates = await loadCandidates(
    client,
    { intakeId, id: { in: applicationIds }, status: "SELECTED" },
    intake.benchmarks,
  );
  const scored = computeFinalSelection(candidates, selectionRules(intake));
  return new Map(scored.map((entry) => [entry.id, entry.totalPoints]));
}

async function loadCandidates(
  client: Client,
  where: Prisma.ApplicationWhereInput,
  benchmarks: RuleIntake["benchmarks"],
): Promise<Candidate[]> {
  const rows = await client.application.findMany({
    where,
    select: {
      id: true,
      orderNo: true,
      cgpaAtApply: true,
      genderAtApply: true,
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
  return rows.map((row) => {
    const result = (stage: string) => row.results.find((candidate) => candidate.stage === stage);
    const physical = result("PHYSICAL");
    const benchmark = benchmarks.find((candidate) => candidate.gender === row.genderAtApply);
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
}
