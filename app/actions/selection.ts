"use server";

import { z } from "zod";
import { checkOfferResponse, type ApplicationFacts } from "@/lib/application-rules";
import { writeAudit } from "@/lib/audit";
import { AuthorizationError, assertBranchScope, requireApplicant, requireRecruiter } from "@/lib/auth/authz";
import { matchesConfirmCode } from "@/lib/confirmation";
import { addDays, dateOnlyToString, malaysiaNow, malaysiaToday, toDateOnly } from "@/lib/clock";
import { OFFER_WINDOW_DAYS } from "@/lib/config";
import { prisma } from "@/lib/db";
import type { FinalizeBlocker } from "@/lib/pipeline";
import { evaluateFinalSelection } from "@/lib/selection-data";
import { lockStage } from "@/lib/stage-lock";

const idField = z.string().min(1).max(64);

export type SelectionActionError =
  | { ok: false; error: "invalid" | "forbidden" | "not_found" | "intake_not_published" }
  | { ok: false; error: "preview_changed" }
  | { ok: false; error: "blocked"; blockers: FinalizeBlocker[] }
  | { ok: false; error: "not_selected" | "already_responded" | "deadline_passed" | "not_confirmed" };

export type SelectionActionResult<T extends object = object> = ({ ok: true } & T) | SelectionActionError;

function guard(error: unknown): SelectionActionError {
  if (error instanceof AuthorizationError) return { ok: false, error: "forbidden" };
  throw error;
}

function facts(row: {
  status: ApplicationFacts["status"];
  currentStage: ApplicationFacts["currentStage"];
  offerResponse: ApplicationFacts["offerResponse"];
  offerDeadline: Date | null;
}): ApplicationFacts {
  return { ...row, offerDeadline: row.offerDeadline ? dateOnlyToString(row.offerDeadline) : null };
}

const finalizeInterviewSchema = z.object({
  intakeId: idField,
  /** From previewFinalSelection. Confirming with it is the explicit, irreversible confirmation. */
  fingerprint: z.string().length(64),
});

/**
 * Finalizes the Interview stage and runs final selection in one transaction. The selection
 * is recomputed here and refused if it differs from the one the recruiter previewed.
 */
export async function finalizeInterview(
  input: unknown,
): Promise<SelectionActionResult<{ selected: number; rejected: number }>> {
  try {
    const recruiter = await requireRecruiter();
    const parsed = finalizeInterviewSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: "invalid" };
    const { intakeId, fingerprint } = parsed.data;

    const intake = await prisma.intake.findUnique({ where: { id: intakeId }, select: { branch: true } });
    if (!intake) return { ok: false, error: "not_found" };
    assertBranchScope(recruiter, intake.branch);

    return await prisma.$transaction(
      async (tx): Promise<SelectionActionResult<{ selected: number; rejected: number }>> => {
        const stageRow = await lockStage(tx, intakeId, "INTERVIEW", "UPDATE");
        if (!stageRow) return { ok: false, error: "not_found" };
        // Same lock order as stage finalize: the stage first, then the intake's applications.
        await tx.$queryRaw`SELECT id FROM "Application" WHERE "intakeId" = ${intakeId} FOR UPDATE`;

        const current = await tx.intake.findUniqueOrThrow({ where: { id: intakeId }, select: { status: true } });
        if (current.status !== "PUBLISHED") return { ok: false, error: "intake_not_published" };

        const today = malaysiaToday();
        const evaluation = await evaluateFinalSelection(tx, intakeId, malaysiaNow());
        if (!("decisions" in evaluation)) return { ok: false, error: "blocked", blockers: evaluation.blockers };
        if (evaluation.fingerprint !== fingerprint) return { ok: false, error: "preview_changed" };

        const now = new Date();
        const offerDeadline = toDateOnly(addDays(today, OFFER_WINDOW_DAYS));
        const selected = evaluation.decisions.filter((decision) => decision.decision === "SELECTED");
        const rejected = evaluation.decisions.filter((decision) => decision.decision === "REJECTED");

        // Ranks differ per applicant, so selected rows are written one by one.
        for (const decision of selected) {
          await tx.application.update({
            where: { id: decision.id },
            data: { status: "SELECTED", rank: decision.rank, offerResponse: "PENDING", offerDeadline },
          });
        }
        // Only a failed interview (or missing results) is a stage failure. Passing everything but ranking outside
        // the quota records no stage, so the applicant reads "not selected" rather than "did not pass the interview".
        const failedInterview = rejected.filter((decision) => decision.reason !== "NOT_RANKED");
        const notRanked = rejected.filter((decision) => decision.reason === "NOT_RANKED");
        if (failedInterview.length > 0) {
          await tx.application.updateMany({
            where: { id: { in: failedInterview.map((decision) => decision.id) } },
            data: { status: "REJECTED", rejectedAtStage: "INTERVIEW" },
          });
        }
        if (notRanked.length > 0) {
          await tx.application.updateMany({
            where: { id: { in: notRanked.map((decision) => decision.id) } },
            data: { status: "REJECTED", rejectedAtStage: null },
          });
        }

        await tx.stageResult.updateMany({
          where: { stage: "INTERVIEW", application: { intakeId } },
          data: { lockedAt: now },
        });
        await tx.intakeStage.update({
          where: { intakeId_stage: { intakeId, stage: "INTERVIEW" } },
          data: { finalizedAt: now, finalizedById: recruiter.id },
        });

        const kindById = new Map(
          evaluation.decisions.map((decision) => [
            decision.id,
            decision.decision === "SELECTED" ? "selection.selected" : "selection.rejected",
          ]),
        );
        const recipients = await tx.application.findMany({
          where: { id: { in: evaluation.decisions.map((decision) => decision.id) } },
          select: { id: true, applicant: { select: { userId: true } } },
        });
        await tx.notification.createMany({
          data: recipients.map((recipient) => ({
            userId: recipient.applicant.userId,
            kind: kindById.get(recipient.id) ?? "selection.rejected",
          })),
        });

        await writeAudit(tx, {
          actorId: recruiter.id,
          actorRole: "recruiter",
          action: "selection.finalize",
          entityType: "IntakeStage",
          entityId: `${intakeId}:INTERVIEW`,
          changedFields: ["finalizedAt", "finalizedById", "status", "rank", "offerResponse", "offerDeadline"],
          remark: `selected ${selected.length}, rejected ${rejected.length}`,
        });
        return { ok: true, selected: selected.length, rejected: rejected.length };
      },
    );
  } catch (error) {
    return guard(error);
  }
}

const respondSchema = z.object({
  applicationId: idField,
  response: z.enum(["ACCEPTED", "DECLINED"]),
  /** The intake's code, sent by the page once the applicant has typed back the number shown. */
  confirmCode: z.string().max(64),
});

/**
 * Accept or decline a selection offer. Accepting withdraws the applicant's other live applications.
 */
export async function respondToOffer(input: unknown): Promise<SelectionActionResult<{ withdrawnOthers: number }>> {
  try {
    const applicant = await requireApplicant();
    const parsed = respondSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: "invalid" };
    if (!applicant.profileId) return { ok: false, error: "not_found" };
    const profileId = applicant.profileId;
    const { applicationId, response, confirmCode } = parsed.data;

    return await prisma.$transaction(async (tx): Promise<SelectionActionResult<{ withdrawnOthers: number }>> => {
      // Serialises this applicant's own responses, so two offers can't both be accepted.
      await tx.$queryRaw`SELECT id FROM "ApplicantProfile" WHERE id = ${profileId} FOR UPDATE`;

      const application = await tx.application.findFirst({
        where: { id: applicationId, applicantId: profileId },
        select: {
          id: true,
          status: true,
          currentStage: true,
          offerResponse: true,
          offerDeadline: true,
          intake: { select: { code: true } },
        },
      });
      if (!application) return { ok: false, error: "not_found" };
      if (!matchesConfirmCode(confirmCode, application.intake.code)) return { ok: false, error: "not_confirmed" };

      const problem = checkOfferResponse(facts(application), malaysiaToday());
      if (problem === "NOT_SELECTED") return { ok: false, error: "not_selected" };
      if (problem === "ALREADY_RESPONDED") return { ok: false, error: "already_responded" };
      if (problem === "DEADLINE_PASSED") return { ok: false, error: "deadline_passed" };

      const now = new Date();
      const updated = await tx.application.updateMany({
        where: { id: application.id, status: "SELECTED", offerResponse: "PENDING" },
        data: { offerResponse: response, offerRespondedAt: now },
      });
      if (updated.count !== 1) return { ok: false, error: "already_responded" };
      await writeAudit(tx, {
        actorId: applicant.id,
        actorRole: "applicant",
        action: response === "ACCEPTED" ? "offer.accept" : "offer.decline",
        entityType: "Application",
        entityId: application.id,
        changedFields: ["offerResponse", "offerRespondedAt"],
      });

      let withdrawnOthers = 0;
      if (response === "ACCEPTED") {
        const others = await tx.application.findMany({
          where: {
            applicantId: profileId,
            id: { not: application.id },
            status: { in: ["IN_PROGRESS", "SELECTED"] },
          },
          select: { id: true },
        });
        if (others.length > 0) {
          const result = await tx.application.updateMany({
            where: { id: { in: others.map((other) => other.id) }, status: { in: ["IN_PROGRESS", "SELECTED"] } },
            data: { status: "WITHDRAWN", withdrawnAt: now },
          });
          withdrawnOthers = result.count;
          for (const other of others) {
            await writeAudit(tx, {
              actorId: applicant.id,
              actorRole: "applicant",
              action: "application.withdraw.on_accept",
              entityType: "Application",
              entityId: other.id,
              changedFields: ["status", "withdrawnAt"],
            });
          }
        }
      }
      return { ok: true, withdrawnOthers };
    });
  } catch (error) {
    return guard(error);
  }
}
