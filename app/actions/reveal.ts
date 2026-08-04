"use server";

import { writeAudit } from "@/lib/audit";
import { AuthorizationError, requireRole } from "@/lib/auth/authz";
import { prisma } from "@/lib/db";
import { revealSchema } from "@/lib/validation/admin";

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
        select: { applicant: { select: { id: true, icNumber: true } } },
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
      return { ok: true, icNumber: application.applicant.icNumber };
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
