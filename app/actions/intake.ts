"use server";

import { z } from "zod";
import type { Branch, Stage, Track } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit";
import { AuthorizationError, assertBranchScope, requireRecruiter } from "@/lib/auth/authz";
import { fromMalaysiaDateTime, toMalaysiaDateTime } from "@/lib/clock";
import { nextCode } from "@/lib/codes";
import { prisma } from "@/lib/db";
import {
  canCompleteIntake,
  canDeleteIntake,
  checkIntakeEdit,
  dateRangesOverlap,
  type IntakeEditError,
} from "@/lib/intake-rules";
import { changedFields, storedIntakeToInput } from "@/lib/intake-mapper";
import { isUniqueViolation } from "@/lib/prisma-errors";
import { requirementsInputSchema, requirementsLocked, sameRequirements } from "@/lib/requirements";
import { intakeInputSchema, type IntakeInput } from "@/lib/validation/intake";

const STAGES: readonly Stage[] = ["VERIFICATION", "APTITUDE", "MEDICAL", "PHYSICAL", "INTERVIEW"];

export interface OverlappingIntake {
  code: string;
  title: string;
}

export type IntakeActionError =
  | { ok: false; error: "invalid" }
  | { ok: false; error: "not_found" }
  | { ok: false; error: "forbidden" }
  | { ok: false; error: "title_taken" }
  | { ok: false; error: "overlap"; overlaps: OverlappingIntake[] }
  | { ok: false; error: "edit_blocked"; reason: IntakeEditError }
  | { ok: false; error: "wrong_status" }
  | { ok: false; error: "requirements_locked" };

export type IntakeActionResult<T extends object = object> = ({ ok: true } & T) | IntakeActionError;

/** Published, not-completed intakes of the same branch and track whose open and close times overlap. */
async function findOverlaps(
  branch: Branch,
  track: Track,
  times: { opensAt: string; closesAt: string },
  excludeId?: string,
): Promise<OverlappingIntake[]> {
  const candidates = await prisma.intake.findMany({
    where: {
      branch,
      track,
      status: "PUBLISHED",
      ...(excludeId ? { id: { not: excludeId } } : {}),
    },
    select: { code: true, title: true, opensAt: true, closesAt: true },
  });
  return candidates
    .filter((candidate) =>
      dateRangesOverlap(times, {
        opensAt: toMalaysiaDateTime(candidate.opensAt),
        closesAt: toMalaysiaDateTime(candidate.closesAt),
      }),
    )
    .map(({ code, title }) => ({ code, title }));
}

function intakeColumns(input: IntakeInput) {
  return {
    title: input.title,
    track: input.track,
    quota: input.quota,
    opensAt: fromMalaysiaDateTime(input.opensAt),
    closesAt: fromMalaysiaDateTime(input.closesAt, "end"),
    location: input.location,
    weightAcademic: input.weights.academic,
    weightAptitude: input.weights.aptitude,
    weightPhysical: input.weights.physical,
    weightInterview: input.weights.interview,
    ageMin: input.ageMin,
    ageMax: input.ageMax,
    minEducation: input.minEducation,
    minCgpa: input.minCgpa,
    aptitudePassScore: input.aptitudePassScore,
    minHeightCm: input.minHeightCm,
    bmiMin: input.bmiMin,
    bmiMax: input.bmiMax,
  };
}

function guard(error: unknown): IntakeActionError {
  if (error instanceof AuthorizationError) return { ok: false, error: "forbidden" };
  throw error;
}

export async function createIntake(
  input: unknown,
  options: { acknowledgeOverlap?: boolean } = {},
): Promise<IntakeActionResult<{ intakeId: string; code: string }>> {
  try {
    const recruiter = await requireRecruiter();
    const parsed = intakeInputSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: "invalid" };
    const data = parsed.data;

    const overlaps = await findOverlaps(recruiter.branch, data.track, data);
    if (overlaps.length > 0 && !options.acknowledgeOverlap) {
      return { ok: false, error: "overlap", overlaps };
    }

    try {
      const created = await prisma.$transaction(async (tx) => {
        const code = await nextCode(tx, `INT-${recruiter.branch}`, Number(data.opensAt.slice(0, 4)));
        const intake = await tx.intake.create({
          data: {
            ...intakeColumns(data),
            code,
            branch: recruiter.branch,
            createdById: recruiter.id,
            benchmarks: {
              create: [
                { gender: "MALE", ...data.benchmarks.MALE },
                { gender: "FEMALE", ...data.benchmarks.FEMALE },
              ],
            },
            stages: { create: STAGES.map((stage) => ({ stage })) },
          },
          select: { id: true, code: true },
        });
        await writeAudit(tx, {
          actorId: recruiter.id,
          actorRole: "recruiter",
          action: "intake.create",
          entityType: "Intake",
          entityId: intake.id,
          changedFields: Object.keys(data),
        });
        return intake;
      });
      return { ok: true, intakeId: created.id, code: created.code };
    } catch (error) {
      if (isUniqueViolation(error)) return { ok: false, error: "title_taken" };
      throw error;
    }
  } catch (error) {
    return guard(error);
  }
}

export async function updateIntake(
  intakeId: string,
  input: unknown,
  options: { acknowledgeOverlap?: boolean } = {},
): Promise<IntakeActionResult> {
  try {
    const recruiter = await requireRecruiter();
    const parsed = intakeInputSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: "invalid" };
    const next = parsed.data;

    const stored = await prisma.intake.findUnique({
      where: { id: intakeId },
      include: {
        benchmarks: true,
        stages: { where: { stage: "VERIFICATION" }, select: { finalizedAt: true } },
        _count: { select: { applications: true } },
      },
    });
    if (!stored) return { ok: false, error: "not_found" };
    assertBranchScope(recruiter, stored.branch);

    const before = storedIntakeToInput(stored);
    const changed = changedFields(before, next);
    if (changed.length === 0) return { ok: true };

    const blocked = checkIntakeEdit(
      {
        status: stored.status,
        applicationCount: stored._count.applications,
        verificationFinalized: stored.stages.some((stage) => stage.finalizedAt !== null),
        opensAt: before.opensAt,
        closesAt: before.closesAt,
      },
      changed,
      next,
    );
    if (blocked) return { ok: false, error: "edit_blocked", reason: blocked };

    if (stored.status === "PUBLISHED" && !options.acknowledgeOverlap) {
      const overlaps = await findOverlaps(stored.branch, next.track, next, stored.id);
      if (overlaps.length > 0) return { ok: false, error: "overlap", overlaps };
    }

    try {
      await prisma.$transaction(async (tx) => {
        await tx.intake.update({ where: { id: stored.id }, data: intakeColumns(next) });
        if (changed.includes("benchmarks")) {
          for (const gender of ["MALE", "FEMALE"] as const) {
            await tx.physicalBenchmark.update({
              where: { intakeId_gender: { intakeId: stored.id, gender } },
              data: next.benchmarks[gender],
            });
          }
        }
        await writeAudit(tx, {
          actorId: recruiter.id,
          actorRole: "recruiter",
          action: "intake.update",
          entityType: "Intake",
          entityId: stored.id,
          changedFields: changed,
        });
      });
    } catch (error) {
      if (isUniqueViolation(error)) return { ok: false, error: "title_taken" };
      throw error;
    }
    return { ok: true };
  } catch (error) {
    return guard(error);
  }
}

export async function publishIntake(intakeId: string): Promise<IntakeActionResult> {
  try {
    const recruiter = await requireRecruiter();
    const intake = await prisma.intake.findUnique({ where: { id: intakeId }, select: { id: true, branch: true } });
    if (!intake) return { ok: false, error: "not_found" };
    assertBranchScope(recruiter, intake.branch);

    // Guarded update so a concurrent publish or delete can't slip through.
    const moved = await prisma.$transaction(async (tx) => {
      const result = await tx.intake.updateMany({
        where: { id: intake.id, status: "DRAFT" },
        data: { status: "PUBLISHED" },
      });
      if (result.count === 1) {
        await writeAudit(tx, {
          actorId: recruiter.id,
          actorRole: "recruiter",
          action: "intake.publish",
          entityType: "Intake",
          entityId: intake.id,
          changedFields: ["status"],
        });
      }
      return result.count === 1;
    });
    return moved ? { ok: true } : { ok: false, error: "wrong_status" };
  } catch (error) {
    return guard(error);
  }
}

export async function completeIntake(intakeId: string): Promise<IntakeActionResult> {
  try {
    const recruiter = await requireRecruiter();
    const intake = await prisma.intake.findUnique({
      where: { id: intakeId },
      select: {
        id: true,
        branch: true,
        status: true,
        stages: { where: { stage: "INTERVIEW" }, select: { finalizedAt: true } },
      },
    });
    if (!intake) return { ok: false, error: "not_found" };
    assertBranchScope(recruiter, intake.branch);

    const allowed = canCompleteIntake({
      status: intake.status,
      interviewFinalized: intake.stages.some((stage) => stage.finalizedAt !== null),
    });
    if (!allowed) return { ok: false, error: "wrong_status" };

    await prisma.$transaction(async (tx) => {
      await tx.intake.update({ where: { id: intake.id }, data: { status: "COMPLETED", completedAt: new Date() } });
      await writeAudit(tx, {
        actorId: recruiter.id,
        actorRole: "recruiter",
        action: "intake.complete",
        entityType: "Intake",
        entityId: intake.id,
        changedFields: ["status", "completedAt"],
      });
    });
    return { ok: true };
  } catch (error) {
    return guard(error);
  }
}

export async function deleteDraftIntake(intakeId: string): Promise<IntakeActionResult> {
  try {
    const recruiter = await requireRecruiter();
    const intake = await prisma.intake.findUnique({
      where: { id: intakeId },
      select: { id: true, branch: true, status: true, _count: { select: { applications: true } } },
    });
    if (!intake) return { ok: false, error: "not_found" };
    assertBranchScope(recruiter, intake.branch);
    if (!canDeleteIntake({ status: intake.status, applicationCount: intake._count.applications })) {
      return { ok: false, error: "wrong_status" };
    }

    await prisma.$transaction(async (tx) => {
      await tx.physicalBenchmark.deleteMany({ where: { intakeId: intake.id } });
      await tx.intakeRequirement.deleteMany({ where: { intakeId: intake.id } });
      await tx.intakeStage.deleteMany({ where: { intakeId: intake.id } });
      await tx.intake.delete({ where: { id: intake.id } });
      await writeAudit(tx, {
        actorId: recruiter.id,
        actorRole: "recruiter",
        action: "intake.delete",
        entityType: "Intake",
        entityId: intake.id,
      });
    });
    return { ok: true };
  } catch (error) {
    return guard(error);
  }
}

/**
 * Replaces the intake's extra requirements (catalogue items, each required or optional).
 * Frozen once the intake has any application, so every applicant faced the same list.
 */
export async function setIntakeRequirements(intakeId: unknown, requirements: unknown): Promise<IntakeActionResult> {
  try {
    const recruiter = await requireRecruiter();
    const parsedId = z.string().min(1).max(64).safeParse(intakeId);
    const parsed = requirementsInputSchema.safeParse(requirements);
    if (!parsedId.success || !parsed.success) return { ok: false, error: "invalid" };
    const next = parsed.data;

    return await prisma.$transaction(async (tx): Promise<IntakeActionResult> => {
      // Applying takes a share lock on the intake row, so no application can slip in while the list changes.
      const locked = await tx.$queryRaw<{ id: string }[]>`SELECT id FROM "Intake" WHERE id = ${parsedId.data} FOR UPDATE`;
      if (locked.length === 0) return { ok: false, error: "not_found" };
      const intake = await tx.intake.findUniqueOrThrow({
        where: { id: parsedId.data },
        select: {
          id: true,
          branch: true,
          status: true,
          requirements: { select: { item: true, required: true } },
          _count: { select: { applications: true } },
        },
      });
      assertBranchScope(recruiter, intake.branch);

      if (sameRequirements(intake.requirements, next)) return { ok: true };
      if (requirementsLocked({ status: intake.status, applicationCount: intake._count.applications })) {
        return { ok: false, error: "requirements_locked" };
      }

      await tx.intakeRequirement.deleteMany({ where: { intakeId: intake.id } });
      if (next.length > 0) {
        await tx.intakeRequirement.createMany({ data: next.map((rule) => ({ intakeId: intake.id, ...rule })) });
      }
      await writeAudit(tx, {
        actorId: recruiter.id,
        actorRole: "recruiter",
        action: "intake.requirements",
        entityType: "Intake",
        entityId: intake.id,
        changedFields: ["requirements"],
      });
      return { ok: true };
    });
  } catch (error) {
    return guard(error);
  }
}
