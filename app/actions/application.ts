"use server";

import { z } from "zod";
import { canApplyUnderCap, canWithdraw, type ApplicationFacts } from "@/lib/application-rules";
import { writeAudit } from "@/lib/audit";
import { AuthorizationError, requireApplicant } from "@/lib/auth/authz";
import { dateOnlyToString, malaysiaNow, malaysiaToday, toMalaysiaDateTime } from "@/lib/clock";
import { nextCode } from "@/lib/codes";
import { getApplicationCap } from "@/lib/settings";
import { prisma } from "@/lib/db";
import { checkEligibility, type EligibilityFailure } from "@/lib/eligibility";
import { isIntakeOpen } from "@/lib/intake-rules";
import { isUniqueViolation } from "@/lib/prisma-errors";

const idSchema = z.string().min(1).max(64);

export type ApplyResult =
  | { ok: true; applicationId: string; code: string }
  | { ok: false; error: "invalid" | "forbidden" | "profile_required" | "not_found" | "not_open" | "already_applied" | "cap_reached" }
  | { ok: false; error: "not_eligible"; failures: EligibilityFailure[] };

export async function applyToIntake(intakeId: unknown): Promise<ApplyResult> {
  try {
    const applicant = await requireApplicant();
    const parsedId = idSchema.safeParse(intakeId);
    if (!parsedId.success) return { ok: false, error: "invalid" };
    if (!applicant.profileId) return { ok: false, error: "profile_required" };
    const profileId = applicant.profileId;
    const today = malaysiaToday();

    try {
      return await prisma.$transaction(async (tx): Promise<ApplyResult> => {
        // Serialises this applicant's concurrent applications so the cap can't be raced.
        await tx.$queryRaw`SELECT id FROM "ApplicantProfile" WHERE id = ${profileId} FOR UPDATE`;

        // Sequential on purpose: a transaction holds one connection, which can't run queries in parallel.
        const profile = await tx.applicantProfile.findUniqueOrThrow({ where: { id: profileId } });
        const intake = await tx.intake.findUnique({ where: { id: parsedId.data } });
        if (!intake || intake.status === "DRAFT") return { ok: false, error: "not_found" };

        const opensAt = toMalaysiaDateTime(intake.opensAt);
        const closesAt = toMalaysiaDateTime(intake.closesAt);
        if (!isIntakeOpen({ status: intake.status, opensAt, closesAt }, malaysiaNow())) {
          return { ok: false, error: "not_open" };
        }

        const eligibility = checkEligibility(
          {
            dateOfBirth: dateOnlyToString(profile.dateOfBirth),
            citizenMalaysian: profile.citizenMalaysian,
            education: profile.education,
            cgpa: profile.cgpa ? profile.cgpa.toNumber() : null,
          },
          {
            track: intake.track,
            ageMin: intake.ageMin,
            ageMax: intake.ageMax,
            minEducation: intake.minEducation,
            minCgpa: intake.minCgpa ? intake.minCgpa.toNumber() : null,
          },
          today,
        );
        if (!eligibility.eligible) return { ok: false, error: "not_eligible", failures: eligibility.failures };

        const existing = await tx.application.findMany({
          where: { applicantId: profileId },
          select: { intakeId: true, status: true, currentStage: true, offerResponse: true, offerDeadline: true },
        });
        // A withdrawn application does not block a new one; the intake being open was checked above.
        if (existing.some((application) => application.intakeId === intake.id && application.status !== "WITHDRAWN")) {
          return { ok: false, error: "already_applied" };
        }
        const facts: ApplicationFacts[] = existing.map((application) => ({
          status: application.status,
          currentStage: application.currentStage,
          offerResponse: application.offerResponse,
          offerDeadline: application.offerDeadline ? dateOnlyToString(application.offerDeadline) : null,
        }));
        if (!canApplyUnderCap(facts, today, await getApplicationCap(tx))) return { ok: false, error: "cap_reached" };

        const year = Number(today.slice(0, 4));
        const code = await nextCode(tx, `APP-${intake.branch}`, year);
        const resultCode = await nextCode(tx, "RES", year);
        const application = await tx.application.create({
          data: {
            code,
            applicantId: profileId,
            intakeId: intake.id,
            educationAtApply: profile.education,
            cgpaAtApply: profile.cgpa,
            results: { create: { code: resultCode, stage: "VERIFICATION" } },
          },
          select: { id: true, code: true },
        });
        await writeAudit(tx, {
          actorId: applicant.id,
          actorRole: "applicant",
          action: "application.create",
          entityType: "Application",
          entityId: application.id,
        });
        return { ok: true, applicationId: application.id, code: application.code };
      });
    } catch (error) {
      // The unique (applicant, intake) index is the last line of defence against double submit.
      if (isUniqueViolation(error)) return { ok: false, error: "already_applied" };
      throw error;
    }
  } catch (error) {
    if (error instanceof AuthorizationError) return { ok: false, error: "forbidden" };
    throw error;
  }
}

export type WithdrawResult = { ok: true } | { ok: false; error: "invalid" | "forbidden" | "not_found" | "not_allowed" };

export async function withdrawApplication(applicationId: unknown): Promise<WithdrawResult> {
  try {
    const applicant = await requireApplicant();
    const parsedId = idSchema.safeParse(applicationId);
    if (!parsedId.success) return { ok: false, error: "invalid" };
    if (!applicant.profileId) return { ok: false, error: "not_found" };

    const application = await prisma.application.findFirst({
      where: { id: parsedId.data, applicantId: applicant.profileId },
      select: { id: true, status: true, currentStage: true },
    });
    if (!application) return { ok: false, error: "not_found" };
    if (!canWithdraw(application)) return { ok: false, error: "not_allowed" };

    const withdrawn = await prisma.$transaction(async (tx) => {
      // Re-checks the same rule in the WHERE clause, so a concurrent finalize can't be overtaken.
      const result = await tx.application.updateMany({
        where: { id: application.id, status: "IN_PROGRESS", currentStage: { not: "INTERVIEW" } },
        data: { status: "WITHDRAWN", withdrawnAt: new Date() },
      });
      if (result.count === 1) {
        await writeAudit(tx, {
          actorId: applicant.id,
          actorRole: "applicant",
          action: "application.withdraw",
          entityType: "Application",
          entityId: application.id,
          changedFields: ["status", "withdrawnAt"],
        });
      }
      return result.count === 1;
    });
    return withdrawn ? { ok: true } : { ok: false, error: "not_allowed" };
  } catch (error) {
    if (error instanceof AuthorizationError) return { ok: false, error: "forbidden" };
    throw error;
  }
}
