import { enterStageResult } from "@/app/actions/stage";
import type { Stage } from "@/generated/prisma/enums";
import { prisma } from "@/lib/db";
import { currentIntakeStage } from "@/lib/pipeline";
import { signInAs } from "../tests/integration/helpers";
import { makeResult, type PanelSet } from "./panel-cohort";

export interface FillReport {
  stage: Stage | "FINISHED";
  filled: number;
  /** Applicants still pending or flagged after the fill. */
  leftForRecruiter: { fullName: string; code: string }[];
}

/** Enters every pending result at the intake's current stage, for generated applicants only. */
export async function fillCurrentStage(set: PanelSet, title: string): Promise<FillReport> {
  const intake = await prisma.intake.findFirst({ where: { title }, include: { stages: true } });
  if (!intake) throw new Error(`"${title}" is not loaded yet. Run: npm run demo:load`);
  const recruiter = await prisma.user.findUniqueOrThrow({
    where: { email: `recruiter.${set.branch.toLowerCase()}@demo.atmjoin.test` },
  });
  const stage = currentIntakeStage(intake.stages);
  if (stage === "FINISHED") return { stage, filled: 0, leftForRecruiter: [] };

  const atStage = { intakeId: intake.id, status: "IN_PROGRESS", currentStage: stage } as const;
  const pending = await prisma.application.findMany({
    where: {
      ...atStage,
      results: { some: { stage, outcome: "PENDING" } },
      applicant: { user: { email: { startsWith: set.emailPrefix } } },
    },
    orderBy: { orderNo: "asc" },
    select: { id: true, orderNo: true, genderAtApply: true },
  });

  signInAs(recruiter.id);
  for (const { id, orderNo, genderAtApply } of pending) {
    const result = await enterStageResult(makeResult({ id, orderNo, gender: genderAtApply }, stage));
    if (!result.ok) throw new Error(`${stage} result failed: ${result.error}`);
  }

  const left = await prisma.application.findMany({
    where: { ...atStage, results: { some: { stage, outcome: { in: ["PENDING", "FLAGGED"] } } } },
    orderBy: { orderNo: "asc" },
    select: { code: true, fullNameAtApply: true },
  });
  return {
    stage,
    filled: pending.length,
    leftForRecruiter: left.map(({ code, fullNameAtApply }) => ({ code, fullName: fullNameAtApply })),
  };
}
