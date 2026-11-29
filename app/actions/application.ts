"use server";

import { z } from "zod";
import { canApplyUnderCap, canWithdraw, type ApplicationFacts } from "@/lib/application-rules";
import { writeAudit } from "@/lib/audit";
import { matchesConfirmCode } from "@/lib/confirmation";
import { CATALOGUE_DOCUMENT_KINDS, missingDocumentKinds } from "@/lib/documents";
import { AuthorizationError, requireApplicant } from "@/lib/auth/authz";
import { dateOnlyToString, malaysiaNow, malaysiaToday, toMalaysiaDateTime } from "@/lib/clock";
import { nextCode } from "@/lib/codes";
import { getApplicationCap } from "@/lib/settings";
import { prisma } from "@/lib/db";
import { checkEligibility, type EligibilityFailure } from "@/lib/eligibility";
import { isIntakeOpen } from "@/lib/intake-rules";
import { isUniqueViolation } from "@/lib/prisma-errors";
import { ALL_REQUIREMENT_ITEMS, DOCUMENT_ITEM_KIND, resolveSubmission, type InfoItem } from "@/lib/requirements";
import type { DocumentKind, Prisma, RequirementItem } from "@/generated/prisma/client";

const idSchema = z.string().min(1).max(64);
// Keys are checked against the intake's requirements by resolveSubmission; this only bounds the shape.
const answersSchema = z
  .record(z.string().max(64), z.unknown())
  .refine((answers) => Object.keys(answers).length <= ALL_REQUIREMENT_ITEMS.length);

export type ApplyResult =
  | { ok: true; applicationId: string; code: string }
  | {
      ok: false;
      error: "invalid" | "forbidden" | "profile_required" | "not_found" | "not_open" | "already_applied" | "cap_reached" | "not_confirmed";
    }
  | { ok: false; error: "not_eligible"; failures: EligibilityFailure[] }
  /** Items are catalogue keys only, never the values that failed. */
  | { ok: false; error: "answers_invalid" | "requirements_missing"; items: RequirementItem[] }
  /** The core documents the applicant has not uploaded yet. */
  | { ok: false; error: "documents_missing"; kinds: DocumentKind[] };

/**
 * `answers` holds the apply form's values for the intake's information items, keyed by item.
 * An item left out is taken from the applicant's saved profile answers; null leaves an optional
 * item blank. The core documents are required and, with any "other" uploads, are attached to the
 * application as they are now; catalogue documents are the applicant's current upload of each kind. Submitted
 * answers that differ from the profile are written back to it, so the next form is pre-filled.
 * `confirmCode` is the intake code the applicant typed to confirm; it must match this intake.
 */
export async function applyToIntake(intakeId: unknown, answers: unknown, confirmCode: unknown): Promise<ApplyResult> {
  try {
    const applicant = await requireApplicant();
    const parsedId = idSchema.safeParse(intakeId);
    const parsedAnswers = answersSchema.safeParse(answers);
    if (!parsedId.success || !parsedAnswers.success) return { ok: false, error: "invalid" };
    if (!applicant.profileId) return { ok: false, error: "profile_required" };
    const profileId = applicant.profileId;
    const today = malaysiaToday();

    try {
      return await prisma.$transaction(async (tx): Promise<ApplyResult> => {
        // Serialises this applicant's concurrent applications so the cap can't be raced.
        await tx.$queryRaw`SELECT id FROM "ApplicantProfile" WHERE id = ${profileId} FOR UPDATE`;

        // Sequential on purpose: a transaction holds one connection, which can't run queries in parallel.
        const profile = await tx.applicantProfile.findUniqueOrThrow({ where: { id: profileId } });
        // Shares the lock setIntakeRequirements takes, so the list can't change under this application.
        await tx.$queryRaw`SELECT id FROM "Intake" WHERE id = ${parsedId.data} FOR SHARE`;
        const intake = await tx.intake.findUnique({
          where: { id: parsedId.data },
          include: { requirements: { select: { item: true, required: true } } },
        });
        if (!intake || intake.status === "DRAFT") return { ok: false, error: "not_found" };
        if (!matchesConfirmCode(confirmCode, intake.code)) return { ok: false, error: "not_confirmed" };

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

        const savedAnswers = await tx.profileAnswer.findMany({ where: { profileId }, select: { item: true, value: true } });
        const currentDocuments = await tx.document.findMany({
          where: { profileId, supersededAt: null },
          select: { id: true, kind: true },
        });
        const submission = resolveSubmission({
          requirements: intake.requirements,
          submitted: parsedAnswers.data,
          profileAnswers: Object.fromEntries(savedAnswers.map((answer) => [answer.item, answer.value])),
          documentIds: Object.fromEntries(currentDocuments.map((document) => [document.kind, document.id])) as Partial<
            Record<DocumentKind, string>
          >,
        });
        const missingDocuments = missingDocumentKinds(
          intake.track,
          currentDocuments.map((document) => document.kind),
        );
        if (missingDocuments.length > 0) return { ok: false, error: "documents_missing", kinds: missingDocuments };
        if (!submission.ok) {
          if (submission.error === "missing") return { ok: false, error: "requirements_missing", items: submission.items };
          if (submission.error === "invalid") return { ok: false, error: "answers_invalid", items: submission.items };
          return { ok: false, error: "invalid" };
        }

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
            fullNameAtApply: profile.fullName,
            icNumberAtApply: profile.icNumber,
            dateOfBirthAtApply: profile.dateOfBirth,
            genderAtApply: profile.gender,
            citizenMalaysianAtApply: profile.citizenMalaysian,
            results: { create: { code: resultCode, stage: "VERIFICATION" } },
            answers: {
              create: submission.answers.map((answer) => ({ item: answer.item, value: answer.value as Prisma.InputJsonValue })),
            },
            documents: {
              create: [
                ...currentDocuments
                  .filter((document) => !CATALOGUE_DOCUMENT_KINDS.includes(document.kind))
                  .map((document) => ({ kind: document.kind, documentId: document.id })),
                ...submission.documents.map((document) => ({ ...document, kind: DOCUMENT_ITEM_KIND[document.item] })),
              ],
            },
          },
          select: { id: true, code: true },
        });
        await writeAudit(tx, {
          actorId: applicant.id,
          actorRole: "applicant",
          action: "application.create",
          entityType: "Application",
          entityId: application.id,
          // Item names only; the answers themselves never reach the audit log.
          changedFields: [...submission.answers.map((answer) => answer.item), ...submission.documents.map((document) => document.item)],
        });
        await writeBackAnswers(tx, applicant.id, profileId, submission.answers.filter((answer) => submission.writeBack.includes(answer.item)));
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

/** Keeps the profile current, so the next apply form is pre-filled with what was just submitted. */
async function writeBackAnswers(
  tx: Prisma.TransactionClient,
  actorId: string,
  profileId: string,
  answers: readonly { item: InfoItem; value: unknown }[],
): Promise<void> {
  if (answers.length === 0) return;
  for (const answer of answers) {
    const value = answer.value as Prisma.InputJsonValue;
    await tx.profileAnswer.upsert({
      where: { profileId_item: { profileId, item: answer.item } },
      create: { profileId, item: answer.item, value },
      update: { value },
    });
  }
  await writeAudit(tx, {
    actorId,
    actorRole: "applicant",
    action: "profile.answers",
    entityType: "ApplicantProfile",
    entityId: profileId,
    changedFields: answers.map((answer) => answer.item),
  });
}

export type WithdrawResult =
  | { ok: true }
  | { ok: false; error: "invalid" | "forbidden" | "not_found" | "not_allowed" | "not_confirmed" };

/** `confirmCode` is the intake code the applicant typed to confirm; it must match the application's intake. */
export async function withdrawApplication(applicationId: unknown, confirmCode: unknown): Promise<WithdrawResult> {
  try {
    const applicant = await requireApplicant();
    const parsedId = idSchema.safeParse(applicationId);
    if (!parsedId.success) return { ok: false, error: "invalid" };
    if (!applicant.profileId) return { ok: false, error: "not_found" };

    const application = await prisma.application.findFirst({
      where: { id: parsedId.data, applicantId: applicant.profileId },
      select: { id: true, status: true, currentStage: true, intake: { select: { code: true } } },
    });
    if (!application) return { ok: false, error: "not_found" };
    if (!matchesConfirmCode(confirmCode, application.intake.code)) return { ok: false, error: "not_confirmed" };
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
