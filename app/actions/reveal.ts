"use server";

import { z } from "zod";
import { writeAudit } from "@/lib/audit";
import { AuthorizationError, requireRecruiter, requireRole } from "@/lib/auth/authz";
import { prisma } from "@/lib/db";
import { INFO_ITEMS, type InfoItem } from "@/lib/requirements";
import { revealByCodeSchema, revealSchema } from "@/lib/validation/admin";

export type RevealError = { ok: false; error: "invalid" | "forbidden" | "not_found" };

export type RevealIcResult = { ok: true; icNumber: string } | RevealError;

export interface RevealedMedical {
  outcome: string;
  heightCm: number | null;
  weightKg: number | null;
  fitForService: boolean | null;
  doctorNote: string | null;
}

export type RevealMedicalResult = ({ ok: true } & RevealedMedical) | RevealError;

function guard(error: unknown): RevealError {
  if (error instanceof AuthorizationError) return { ok: false, error: "forbidden" };
  throw error;
}

/**
 * The only way a super_admin reads an IC number. The audit entry is written in the same
 * transaction as the read, so there is no reveal without a record. The entry names the
 * reason and the target, never the IC value.
 */
export async function revealApplicantIc(input: unknown): Promise<RevealIcResult> {
  try {
    const admin = await requireRole("super_admin");
    const parsed = revealSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: "invalid" };
    const { applicationId, reason } = parsed.data;

    return await prisma.$transaction(async (tx): Promise<RevealIcResult> => {
      const application = await tx.application.findUnique({
        where: { id: applicationId },
        select: { icNumberAtApply: true, applicant: { select: { id: true } } },
      });
      if (!application) return { ok: false, error: "not_found" };
      await writeAudit(tx, {
        actorId: admin.id,
        actorRole: "super_admin",
        action: "reveal.ic",
        entityType: "ApplicantProfile",
        entityId: application.applicant.id,
        remark: reason,
      });
      return { ok: true, icNumber: application.icNumberAtApply };
    });
  } catch (error) {
    return guard(error);
  }
}

/** Medical values of the applicant's Medical result, behind the same audited reveal. */
export async function revealApplicantMedical(input: unknown): Promise<RevealMedicalResult> {
  try {
    const admin = await requireRole("super_admin");
    const parsed = revealSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: "invalid" };
    const { applicationId, reason } = parsed.data;

    return await prisma.$transaction(async (tx): Promise<RevealMedicalResult> => {
      const result = await tx.stageResult.findUnique({
        where: { applicationId_stage: { applicationId, stage: "MEDICAL" } },
      });
      if (!result) return { ok: false, error: "not_found" };
      await writeAudit(tx, {
        actorId: admin.id,
        actorRole: "super_admin",
        action: "reveal.medical",
        entityType: "StageResult",
        entityId: result.id,
        remark: reason,
      });
      return {
        ok: true,
        outcome: result.outcome,
        heightCm: result.heightCm,
        weightKg: result.weightKg ? result.weightKg.toNumber() : null,
        fitForService: result.fitForService,
        doctorNote: result.doctorNote,
      };
    });
  } catch (error) {
    return guard(error);
  }
}

export type RevealByCodeResult =
  | { ok: true; kind: "IC"; icNumber: string }
  | ({ ok: true; kind: "MEDICAL" } & RevealedMedical)
  | RevealError;

/**
 * Same audited reveals, found by the application code a person can read out, so the page needs no ids.
 * Looking a code up reveals nothing; the audited reveal below it is what returns data.
 */
export async function revealByCode(input: unknown): Promise<RevealByCodeResult> {
  try {
    await requireRole("super_admin");
    const parsed = revealByCodeSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: "invalid" };
    const { code, kind, reason } = parsed.data;

    const application = await prisma.application.findUnique({
      where: { code },
      select: { id: true },
    });
    if (!application) return { ok: false, error: "not_found" };

    if (kind === "IC") {
      const result = await revealApplicantIc({ applicationId: application.id, reason });
      return result.ok ? { ok: true, kind: "IC", icNumber: result.icNumber } : result;
    }
    const result = await revealApplicantMedical({ applicationId: application.id, reason });
    return result.ok ? { ...result, kind: "MEDICAL" } : result;
  } catch (error) {
    return guard(error);
  }
}

export type RevealAnswerResult = { ok: true; item: InfoItem; value: unknown } | RevealError;

const revealAnswerSchema = revealSchema.extend({ item: z.enum(INFO_ITEMS as [InfoItem, ...InfoItem[]]) });

/**
 * A recruiter reads a sensitive answer (next of kin, declarations) of an application in their
 * own branch. Same pattern as the IC reveal: the audit entry, with the reason and the item name
 * but never the value, is written in the same transaction as the read.
 */
export async function revealApplicationAnswer(input: unknown): Promise<RevealAnswerResult> {
  try {
    const recruiter = await requireRecruiter();
    const parsed = revealAnswerSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: "invalid" };
    const { applicationId, item, reason } = parsed.data;

    return await prisma.$transaction(async (tx): Promise<RevealAnswerResult> => {
      const answer = await tx.applicationAnswer.findFirst({
        where: { applicationId, item, application: { intake: { branch: recruiter.branch } } },
        select: { id: true, value: true },
      });
      if (!answer) return { ok: false, error: "not_found" };
      await writeAudit(tx, {
        actorId: recruiter.id,
        actorRole: "recruiter",
        action: "reveal.answer",
        entityType: "Application",
        entityId: applicationId,
        changedFields: [item],
        remark: reason,
      });
      return { ok: true, item, value: answer.value };
    });
  } catch (error) {
    return guard(error);
  }
}
