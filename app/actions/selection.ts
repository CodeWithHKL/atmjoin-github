"use server";

import { z } from "zod";
import { checkOfferResponse, freePlaces, type ApplicationFacts } from "@/lib/application-rules";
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
  | { ok: false; error: "no_free_place" | "waitlist_empty" | "not_waitlisted" | "not_next" | "too_many" }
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
): Promise<SelectionActionResult<{ selected: number; waitlisted: number; rejected: number }>> {
  try {
    const recruiter = await requireRecruiter();
    const parsed = finalizeInterviewSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: "invalid" };
    const { intakeId, fingerprint } = parsed.data;

    const intake = await prisma.intake.findUnique({ where: { id: intakeId }, select: { branch: true } });
    if (!intake) return { ok: false, error: "not_found" };
    assertBranchScope(recruiter, intake.branch);

    return await prisma.$transaction(
      async (tx): Promise<SelectionActionResult<{ selected: number; waitlisted: number; rejected: number }>> => {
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
        const waitlisted = evaluation.decisions.filter((decision) => decision.decision === "WAITLISTED");
        const rejected = evaluation.decisions.filter((decision) => decision.decision === "REJECTED");

        // Ranks differ per applicant, so selected and waitlisted rows are written one by one.
        for (const decision of selected) {
          await tx.application.update({
            where: { id: decision.id },
            data: { status: "SELECTED", rank: decision.rank, offerResponse: "PENDING", offerDeadline },
          });
        }
        for (const decision of waitlisted) {
          await tx.application.update({ where: { id: decision.id }, data: { status: "WAITLISTED", rank: decision.rank } });
        }
        if (rejected.length > 0) {
          await tx.application.updateMany({
            where: { id: { in: rejected.map((decision) => decision.id) } },
            data: { status: "REJECTED", rejectedAtStage: "INTERVIEW" },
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
            decision.decision === "SELECTED"
              ? "selection.selected"
              : decision.decision === "WAITLISTED"
                ? "selection.waitlisted"
                : "selection.rejected",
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
          remark: `selected ${selected.length}, waitlisted ${waitlisted.length}, rejected ${rejected.length}`,
        });
        return { ok: true, selected: selected.length, waitlisted: waitlisted.length, rejected: rejected.length };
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
 * Accept or decline a selection offer. Accepting withdraws the applicant's other live
 * applications, which can free places in those intakes.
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
            status: { in: ["IN_PROGRESS", "WAITLISTED", "SELECTED"] },
          },
          select: { id: true },
        });
        if (others.length > 0) {
          const result = await tx.application.updateMany({
            where: { id: { in: others.map((other) => other.id) }, status: { in: ["IN_PROGRESS", "WAITLISTED", "SELECTED"] } },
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

const promoteSchema = z.object({
  intakeId: idField,
  /** Optional guard: promote exactly this applicant, and fail safely if they are no longer next. */
  applicationId: idField.optional(),
});

/** Gives a freed place to the next waitlisted applicant, who then gets a fresh offer window. */
export async function promoteNextWaitlisted(input: unknown): Promise<SelectionActionResult<{ applicationId: string }>> {
  try {
    const recruiter = await requireRecruiter();
    const parsed = promoteSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: "invalid" };
    const { intakeId, applicationId } = parsed.data;

    const intake = await prisma.intake.findUnique({ where: { id: intakeId }, select: { branch: true } });
    if (!intake) return { ok: false, error: "not_found" };
    assertBranchScope(recruiter, intake.branch);

    return await prisma.$transaction(async (tx): Promise<SelectionActionResult<{ applicationId: string }>> => {
      // One promotion at a time per intake, so two recruiters can't take the same place.
      const locked = await tx.$queryRaw<{ status: string; quota: number }[]>`
        SELECT status, quota FROM "Intake" WHERE id = ${intakeId} FOR UPDATE`;
      const current = locked[0];
      if (!current) return { ok: false, error: "not_found" };
      // Completed intakes no longer promote.
      if (current.status !== "PUBLISHED") return { ok: false, error: "intake_not_published" };

      const today = malaysiaToday();
      const selected = await tx.application.findMany({
        where: { intakeId, status: "SELECTED" },
        select: { status: true, currentStage: true, offerResponse: true, offerDeadline: true },
      });
      if (freePlaces(selected.map(facts), current.quota, today) < 1) return { ok: false, error: "no_free_place" };

      const next = await tx.application.findFirst({
        where: { intakeId, status: "WAITLISTED" },
        orderBy: { rank: "asc" },
        select: { id: true, applicant: { select: { userId: true } } },
      });
      if (applicationId) {
        const requested = await tx.application.findFirst({
          where: { id: applicationId, intakeId },
          select: { status: true },
        });
        if (!requested || requested.status !== "WAITLISTED") return { ok: false, error: "not_waitlisted" };
        if (next?.id !== applicationId) return { ok: false, error: "not_next" };
      }
      if (!next) return { ok: false, error: "waitlist_empty" };

      const promoted = await tx.application.updateMany({
        where: { id: next.id, status: "WAITLISTED" },
        data: {
          status: "SELECTED",
          offerResponse: "PENDING",
          offerDeadline: toDateOnly(addDays(today, OFFER_WINDOW_DAYS)),
          offerRespondedAt: null,
          promotedAt: new Date(),
        },
      });
      if (promoted.count !== 1) return { ok: false, error: "not_waitlisted" };

      await tx.notification.create({ data: { userId: next.applicant.userId, kind: "selection.promoted" } });
      await writeAudit(tx, {
        actorId: recruiter.id,
        actorRole: "recruiter",
        action: "selection.promote",
        entityType: "Application",
        entityId: next.id,
        changedFields: ["status", "offerResponse", "offerDeadline", "promotedAt"],
      });
      return { ok: true, applicationId: next.id };
    });
  } catch (error) {
    return guard(error);
  }
}

const promoteBatchSchema = z.object({
  intakeId: idField,
  /** How many to promote. Left out means "fill every free place the waitlist can cover". */
  count: z.number().int().min(1).max(1000).optional(),
});

/** Rolls the whole batch back if any promotion in it no longer applies. */
class BatchConflict extends Error {}

/**
 * Promotes the top-ranked waitlisted applicants in one transaction, so a batch is all or nothing. Same lock
 * and rules as promoteNextWaitlisted, which stays for the one-person case. An explicit count above the free
 * places is refused rather than quietly shortened; "fill" (no count) takes as many as fit.
 */
export async function promoteWaitlistedBatch(input: unknown): Promise<SelectionActionResult<{ promoted: number }>> {
  try {
    const recruiter = await requireRecruiter();
    const parsed = promoteBatchSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: "invalid" };
    const { intakeId, count } = parsed.data;

    const intake = await prisma.intake.findUnique({ where: { id: intakeId }, select: { branch: true } });
    if (!intake) return { ok: false, error: "not_found" };
    assertBranchScope(recruiter, intake.branch);

    return await prisma.$transaction(async (tx): Promise<SelectionActionResult<{ promoted: number }>> => {
      const locked = await tx.$queryRaw<{ status: string; quota: number }[]>`
        SELECT status, quota FROM "Intake" WHERE id = ${intakeId} FOR UPDATE`;
      const current = locked[0];
      if (!current) return { ok: false, error: "not_found" };
      if (current.status !== "PUBLISHED") return { ok: false, error: "intake_not_published" };

      const today = malaysiaToday();
      const selected = await tx.application.findMany({
        where: { intakeId, status: "SELECTED" },
        select: { status: true, currentStage: true, offerResponse: true, offerDeadline: true },
      });
      const free = freePlaces(selected.map(facts), current.quota, today);
      if (free < 1) return { ok: false, error: "no_free_place" };
      if (count !== undefined && count > free) return { ok: false, error: "too_many" };

      const next = await tx.application.findMany({
        where: { intakeId, status: "WAITLISTED" },
        orderBy: { rank: "asc" },
        take: count ?? free,
        select: { id: true, applicant: { select: { userId: true } } },
      });
      if (next.length === 0) return { ok: false, error: "waitlist_empty" };
      // An explicit count the waitlist cannot cover is refused too, so the recruiter sees why
      if (count !== undefined && next.length < count) return { ok: false, error: "waitlist_empty" };

      const promoted = await tx.application.updateMany({
        where: { id: { in: next.map((row) => row.id) }, status: "WAITLISTED" },
        data: {
          status: "SELECTED",
          offerResponse: "PENDING",
          offerDeadline: toDateOnly(addDays(today, OFFER_WINDOW_DAYS)),
          offerRespondedAt: null,
          promotedAt: new Date(),
        },
      });
      // Someone left the waitlist meanwhile (a withdrawal): undo the batch instead of promoting fewer
      if (promoted.count !== next.length) throw new BatchConflict();

      await tx.notification.createMany({
        data: next.map((row) => ({ userId: row.applicant.userId, kind: "selection.promoted" })),
      });
      // One entry per person, so each application's history reads the same as a single promotion
      for (const row of next) {
        await writeAudit(tx, {
          actorId: recruiter.id,
          actorRole: "recruiter",
          action: "selection.promote",
          entityType: "Application",
          entityId: row.id,
          changedFields: ["status", "offerResponse", "offerDeadline", "promotedAt"],
        });
      }
      return { ok: true, promoted: next.length };
    });
  } catch (error) {
    if (error instanceof BatchConflict) return { ok: false, error: "not_waitlisted" };
    return guard(error);
  }
}
