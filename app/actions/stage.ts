"use server";

import type { Stage, StageResult } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit";
import { AuthorizationError, assertBranchScope, requireRecruiter, type RecruiterUser } from "@/lib/auth/authz";
import { dateOnlyToString, malaysiaNow, malaysiaToday, toDateOnly, toMalaysiaDateTime } from "@/lib/clock";
import { nextCodes } from "@/lib/codes";
import { prisma } from "@/lib/db";
import {
  ENTRY_STAGES,
  FINALIZE_STAGES,
  checkFinalizeGate,
  checkResultTransition,
  nextStage,
  planFinalize,
  previousStage,
  type FinalizeBlocker,
} from "@/lib/pipeline";
import { changedFields } from "@/lib/intake-mapper";
import { lockStage } from "@/lib/stage-lock";
import { loadStageFacts } from "@/lib/stage-data";
import { buildStageEntry, type BuiltEntry, type EntryCriteria } from "@/lib/stage-entry";
import { enterResultSchema, finalizeStageSchema, flagResultSchema, stageScheduleSchema } from "@/lib/validation/stage";

export type StageActionError =
  | { ok: false; error: "invalid" | "forbidden" | "not_found" | "stage_not_supported" }
  | { ok: false; error: "stage_finalized" | "not_at_stage" | "intake_not_published" }
  | { ok: false; error: "remark_required" | "no_change" }
  | { ok: false; error: "blocked"; blockers: FinalizeBlocker[] };

export type StageActionResult<T extends object = object> = ({ ok: true } & T) | StageActionError;

function guard(error: unknown): StageActionError {
  if (error instanceof AuthorizationError) return { ok: false, error: "forbidden" };
  throw error;
}

async function recruiterForIntake(intakeId: string): Promise<{ recruiter: RecruiterUser; status: string } | null> {
  const recruiter = await requireRecruiter();
  const intake = await prisma.intake.findUnique({ where: { id: intakeId }, select: { branch: true, status: true } });
  if (!intake) return null;
  assertBranchScope(recruiter, intake.branch);
  return { recruiter, status: intake.status };
}

interface ResultChange {
  applicationId: string;
  stage: Stage;
  remark: string | null;
  /** Builds the outcome and measurements once the intake criteria are known. */
  build: (criteria: EntryCriteria) => BuiltEntry;
}

/** Sensitive columns are compared and stored here but only their names reach the audit log. */
function storedMeasurements(result: StageResult, keys: string[]): Record<string, unknown> {
  const all: Record<string, unknown> = {
    aptitudeScore: result.aptitudeScore,
    heightCm: result.heightCm,
    weightKg: result.weightKg ? result.weightKg.toNumber() : null,
    fitForService: result.fitForService,
    doctorNote: result.doctorNote,
    runSeconds: result.runSeconds,
    pushUps: result.pushUps,
    sitUps: result.sitUps,
    interviewScore: result.interviewScore,
  };
  return Object.fromEntries(keys.map((key) => [key, all[key]]));
}

async function applyResultChange(recruiter: RecruiterUser, change: ResultChange): Promise<StageActionResult> {
  const { applicationId, stage, remark } = change;

  const application = await prisma.application.findUnique({
    where: { id: applicationId },
    select: { intakeId: true, intake: { select: { branch: true } } },
  });
  if (!application) return { ok: false, error: "not_found" };
  assertBranchScope(recruiter, application.intake.branch);

  return prisma.$transaction(async (tx): Promise<StageActionResult> => {
    const stageRow = await lockStage(tx, application.intakeId, stage, "SHARE");
    if (!stageRow) return { ok: false, error: "not_found" };
    if (stageRow.finalizedAt) return { ok: false, error: "stage_finalized" };

    // Read after the lock so a concurrent finalize can't have moved the applicant on.
    const current = await tx.application.findUniqueOrThrow({
      where: { id: applicationId },
      select: {
        status: true,
        currentStage: true,
        results: { where: { stage } },
        applicant: { select: { gender: true } },
        intake: {
          select: {
            aptitudePassScore: true,
            minHeightCm: true,
            bmiMin: true,
            bmiMax: true,
            benchmarks: true,
          },
        },
      },
    });
    const result = current.results[0];
    if (current.status !== "IN_PROGRESS" || current.currentStage !== stage || !result) {
      return { ok: false, error: "not_at_stage" };
    }

    const benchmark = current.intake.benchmarks.find((candidate) => candidate.gender === current.applicant.gender);
    if (!benchmark) throw new Error("Intake is missing a benchmark for the applicant's gender");
    const built = change.build({
      aptitudePassScore: current.intake.aptitudePassScore,
      medical: {
        minHeightCm: current.intake.minHeightCm,
        bmiMin: current.intake.bmiMin.toNumber(),
        bmiMax: current.intake.bmiMax.toNumber(),
      },
      benchmark,
    });

    const keys = Object.keys(built.measurements);
    const measurementChanges = changedFields(storedMeasurements(result, keys), built.measurements as Record<string, unknown>);
    const problem = checkResultTransition(result.outcome, built.outcome, remark, {
      measurementsChanged: measurementChanges.length > 0,
    });
    if (problem === "NO_CHANGE") return { ok: false, error: "no_change" };
    if (problem === "REMARK_REQUIRED") return { ok: false, error: "remark_required" };

    await tx.stageResult.update({
      where: { id: result.id },
      data: {
        ...built.measurements,
        outcome: built.outcome,
        // Keep the earlier remark when this change doesn't supply a new one.
        remark: remark ?? result.remark,
        enteredById: recruiter.id,
        enteredAt: new Date(),
      },
    });
    await writeAudit(tx, {
      actorId: recruiter.id,
      actorRole: "recruiter",
      action: "stage.result.enter",
      entityType: "StageResult",
      entityId: result.id,
      // Names only: scores, medical values and remarks never appear here.
      changedFields: [
        ...(built.outcome !== result.outcome ? ["outcome"] : []),
        ...measurementChanges,
        ...(remark !== null && remark !== result.remark ? ["remark"] : []),
      ],
    });
    return { ok: true };
  });
}

export async function enterStageResult(input: unknown): Promise<StageActionResult> {
  try {
    const recruiter = await requireRecruiter();
    const parsed = enterResultSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: "invalid" };
    const entry = parsed.data;
    if (!ENTRY_STAGES.includes(entry.stage)) return { ok: false, error: "stage_not_supported" };

    return await applyResultChange(recruiter, {
      applicationId: entry.applicationId,
      stage: entry.stage,
      remark: entry.remark,
      build: (criteria) => buildStageEntry(entry, criteria),
    });
  } catch (error) {
    return guard(error);
  }
}

/** Marks a result as needing review. Measurements already entered are kept. */
export async function flagStageResult(input: unknown): Promise<StageActionResult> {
  try {
    const recruiter = await requireRecruiter();
    const parsed = flagResultSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: "invalid" };
    const { applicationId, stage, remark } = parsed.data;

    return await applyResultChange(recruiter, {
      applicationId,
      stage,
      remark,
      build: () => ({ outcome: "FLAGGED", measurements: {} }),
    });
  } catch (error) {
    return guard(error);
  }
}

export async function finalizeStage(input: unknown): Promise<StageActionResult<{ advanced: number; rejected: number }>> {
  try {
    const parsed = finalizeStageSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: "invalid" };
    const { intakeId, stage } = parsed.data;
    if (!FINALIZE_STAGES.includes(stage)) return { ok: false, error: "stage_not_supported" };

    const scope = await recruiterForIntake(intakeId);
    if (!scope) return { ok: false, error: "not_found" };
    const { recruiter } = scope;
    const next = nextStage(stage);
    // The last stage triggers final selection, which has its own action.
    if (!next) return { ok: false, error: "stage_not_supported" };

    return await prisma.$transaction(
      async (tx): Promise<StageActionResult<{ advanced: number; rejected: number }>> => {
        const stageRow = await lockStage(tx, intakeId, stage, "UPDATE");
        if (!stageRow) return { ok: false, error: "not_found" };

        const intake = await tx.intake.findUniqueOrThrow({
          where: { id: intakeId },
          select: { status: true, closesAt: true, branch: true },
        });
        if (intake.status !== "PUBLISHED") return { ok: false, error: "intake_not_published" };

        const previous = previousStage(stage);
        const previousRow = previous
          ? await tx.intakeStage.findUniqueOrThrow({ where: { intakeId_stage: { intakeId, stage: previous } } })
          : null;

        // Lock the intake's applications too, so a concurrent withdrawal either lands
        // before the facts are read or waits until this finalize commits.
        await tx.$queryRaw`SELECT id FROM "Application" WHERE "intakeId" = ${intakeId} FOR UPDATE`;

        // Everything is re-checked after the locks, so a double submit or a concurrent
        // result entry cannot slip past the gate.
        const facts = await loadStageFacts(tx, intakeId, stage);
        const blockers = checkFinalizeGate({
          stage,
          stageFinalized: stageRow.finalizedAt !== null,
          previousStageFinalized: previousRow ? previousRow.finalizedAt !== null : null,
          closesAt: toMalaysiaDateTime(intake.closesAt),
          now: malaysiaNow(),
          applicants: facts,
        });
        if (blockers.length > 0) return { ok: false, error: "blocked", blockers };

        const plan = planFinalize(facts, stage);
        const now = new Date();
        const year = Number(malaysiaToday().slice(0, 4));

        if (plan.advance.length > 0) {
          await tx.application.updateMany({ where: { id: { in: plan.advance } }, data: { currentStage: next } });
          const codes = await nextCodes(tx, "RES", year, plan.advance.length);
          await tx.stageResult.createMany({
            data: plan.advance.map((applicationId, index) => ({
              code: codes[index],
              applicationId,
              stage: next,
            })),
          });
        }
        if (plan.reject.length > 0) {
          await tx.application.updateMany({
            where: { id: { in: plan.reject } },
            data: { status: "REJECTED", rejectedAtStage: stage },
          });
        }
        await tx.stageResult.updateMany({
          where: { stage, application: { intakeId } },
          data: { lockedAt: now },
        });
        await tx.intakeStage.update({
          where: { intakeId_stage: { intakeId, stage } },
          data: { finalizedAt: now, finalizedById: recruiter.id },
        });

        const recipients = await tx.application.findMany({
          where: { id: { in: [...plan.advance, ...plan.reject] } },
          select: { id: true, applicant: { select: { userId: true } } },
        });
        const advancing = new Set(plan.advance);
        await tx.notification.createMany({
          data: recipients.map((recipient) => ({
            userId: recipient.applicant.userId,
            kind: advancing.has(recipient.id) ? "stage.passed" : "stage.rejected",
            params: { stage },
          })),
        });

        await writeAudit(tx, {
          actorId: recruiter.id,
          actorRole: "recruiter",
          action: "stage.finalize",
          entityType: "IntakeStage",
          entityId: `${intakeId}:${stage}`,
          changedFields: ["finalizedAt", "finalizedById"],
          remark: `advanced ${plan.advance.length}, rejected ${plan.reject.length}`,
        });
        return { ok: true, advanced: plan.advance.length, rejected: plan.reject.length };
      },
    );
  } catch (error) {
    return guard(error);
  }
}

export async function setStageSchedule(input: unknown): Promise<StageActionResult> {
  try {
    const parsed = stageScheduleSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: "invalid" };
    const { intakeId, stage, scheduledOn, scheduledTime, venue } = parsed.data;

    const scope = await recruiterForIntake(intakeId);
    if (!scope) return { ok: false, error: "not_found" };
    const { recruiter } = scope;

    return await prisma.$transaction(async (tx): Promise<StageActionResult> => {
      const stageRow = await lockStage(tx, intakeId, stage, "UPDATE");
      if (!stageRow) return { ok: false, error: "not_found" };
      if (stageRow.finalizedAt) return { ok: false, error: "stage_finalized" };

      const before = await tx.intakeStage.findUniqueOrThrow({ where: { intakeId_stage: { intakeId, stage } } });
      const changed = [
        ...(dateOnlyOrNull(before.scheduledOn) !== scheduledOn ? ["scheduledOn"] : []),
        ...(before.scheduledTime !== scheduledTime ? ["scheduledTime"] : []),
        ...(before.venue !== venue ? ["venue"] : []),
      ];
      if (changed.length === 0) return { ok: false, error: "no_change" };

      await tx.intakeStage.update({
        where: { intakeId_stage: { intakeId, stage } },
        data: { scheduledOn: scheduledOn ? toDateOnly(scheduledOn) : null, scheduledTime, venue },
      });

      // Tell the applicants who are at this stage now.
      const atStage = await tx.application.findMany({
        where: { intakeId, status: "IN_PROGRESS", currentStage: stage },
        select: { applicant: { select: { userId: true } } },
      });
      await tx.notification.createMany({
        data: atStage.map((row) => ({ userId: row.applicant.userId, kind: "schedule.set", params: { stage } })),
      });

      await writeAudit(tx, {
        actorId: recruiter.id,
        actorRole: "recruiter",
        action: "stage.schedule.set",
        entityType: "IntakeStage",
        entityId: `${intakeId}:${stage}`,
        changedFields: changed,
      });
      return { ok: true };
    });
  } catch (error) {
    return guard(error);
  }
}

function dateOnlyOrNull(value: Date | null): string | null {
  return value ? dateOnlyToString(value) : null;
}
