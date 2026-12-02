import { z } from "zod";
import { ResultOutcome, Stage, type DocumentKind } from "@/generated/prisma/enums";
import type { Prisma } from "@/generated/prisma/client";
import { intakeSearchWhere } from "@/lib/applicant-search";
import { effectiveOffer } from "@/lib/application-rules";
import { requireApplicant, requireRecruiter, requireRole } from "@/lib/auth/authz";
import { dateOnlyToString, malaysiaNow, malaysiaToday, toMalaysiaDateTime } from "@/lib/clock";
import { prisma } from "@/lib/db";
import { missingDocumentKinds } from "@/lib/documents";
import { buildPage, pageParamSchema, pageWindow, type Page } from "@/lib/pagination";
import {
  STAGE_ORDER,
  applicantStageStatus,
  checkFinalizeGate,
  previousStage,
  stageProgressState,
  type ApplicantStageStatus,
  type FinalizeBlocker,
  type StageProgressState,
} from "@/lib/pipeline";
import { loadStageFacts } from "@/lib/stage-data";

export interface StageOverview {
  stage: Stage;
  finalized: boolean;
  state: StageProgressState;
  scheduledOn: string | null;
  scheduledTime: string | null;
  venue: string | null;
  /** Applicants currently at this stage, by outcome. */
  counts: Record<ResultOutcome, number>;
  /** Empty means the recruiter can finalize now. */
  blockers: FinalizeBlocker[];
}

/** Per-stage state for one intake of the recruiter's own branch, or null if not theirs. */
export async function getIntakeStageOverview(intakeId: string): Promise<StageOverview[] | null> {
  const recruiter = await requireRecruiter();
  return stageOverview({ id: intakeId, branch: recruiter.branch });
}

/** The same overview of any intake, for the super admin's read-only intake page. */
export async function getIntakeStageOverviewForAdmin(intakeId: string): Promise<StageOverview[] | null> {
  await requireRole("super_admin");
  return stageOverview({ id: intakeId });
}

async function stageOverview(where: Prisma.IntakeWhereInput & { id: string }): Promise<StageOverview[] | null> {
  const intakeId = where.id;
  const intake = await prisma.intake.findFirst({
    where,
    select: { status: true, closesAt: true, stages: true },
  });
  if (!intake) return null;

  const now = malaysiaNow();
  const finalizedByStage = new Map(intake.stages.map((row) => [row.stage, row.finalizedAt !== null]));

  return Promise.all(
    STAGE_ORDER.map(async (stage) => {
      const row = intake.stages.find((candidate) => candidate.stage === stage);
      const facts = await loadStageFacts(prisma, intakeId, stage);
      const counts: Record<ResultOutcome, number> = { PENDING: 0, PASSED: 0, FAILED: 0, FLAGGED: 0 };
      for (const applicant of facts) {
        if (applicant.status === "IN_PROGRESS" && applicant.currentStage === stage) counts[applicant.outcome] += 1;
      }
      const previous = previousStage(stage);
      return {
        stage,
        finalized: finalizedByStage.get(stage) ?? false,
        state: stageProgressState(stage, intake.stages, intake.status),
        scheduledOn: row?.scheduledOn ? dateOnlyToString(row.scheduledOn) : null,
        scheduledTime: row?.scheduledTime ?? null,
        venue: row?.venue ?? null,
        counts,
        blockers: checkFinalizeGate({
          stage,
          stageFinalized: finalizedByStage.get(stage) ?? false,
          previousStageFinalized: previous ? (finalizedByStage.get(previous) ?? false) : null,
          closesAt: toMalaysiaDateTime(intake.closesAt),
          now,
          applicants: facts,
        }),
      };
    }),
  );
}

const worklistFilterSchema = z.object({
  q: z.string().trim().max(80).optional().catch(undefined),
  outcome: z.enum(ResultOutcome).optional().catch(undefined),
  page: pageParamSchema,
});

export interface WorklistRow {
  applicationId: string;
  applicationCode: string;
  // Name only: IC number, phone, address and medical data never appear in lists.
  applicantName: string;
  outcome: ResultOutcome;
  remark: string | null;
  locked: boolean;
  /** Required documents not sent with the application (only possible for applications from before 2026-11-30). */
  missingDocuments: DocumentKind[];
}

/** Applicants currently at `stage` whose result a recruiter can enter or change. */
export async function listStageWorklist(
  intakeId: string,
  stage: Stage,
  rawFilters: unknown,
): Promise<Page<WorklistRow> | null> {
  const recruiter = await requireRecruiter();
  const filters = worklistFilterSchema.parse(rawFilters ?? {});
  const intake = await prisma.intake.findFirst({
    where: { id: intakeId, branch: recruiter.branch },
    select: { id: true, track: true },
  });
  if (!intake) return null;

  // After finalize, passers have moved on and failers are rejected, so "currently at this stage" would be empty.
  // A finalized stage lists everyone who has a result there (withdrawn applicants excluded), read-only.
  const stageRow = await prisma.intakeStage.findUnique({
    where: { intakeId_stage: { intakeId: intake.id, stage } },
    select: { finalizedAt: true },
  });
  const where: Prisma.StageResultWhereInput = {
    stage,
    ...(filters.outcome ? { outcome: filters.outcome } : {}),
    application: {
      ...(stageRow?.finalizedAt
        ? { intakeId: intake.id, status: { not: "WITHDRAWN" } }
        : { intakeId: intake.id, status: "IN_PROGRESS", currentStage: stage }),
      ...intakeSearchWhere(filters.q),
    },
  };
  const [rows, total] = await Promise.all([
    prisma.stageResult.findMany({
      where,
      orderBy: [{ application: { orderNo: "asc" } }],
      ...pageWindow(filters.page),
      select: {
        outcome: true,
        remark: true,
        lockedAt: true,
        application: { select: { id: true, code: true, applicantId: true, fullNameAtApply: true } },
      },
    }),
    prisma.stageResult.count({ where }),
  ]);

  // What was sent with each application, not the applicant's library today
  const documents = await prisma.applicationDocument.findMany({
    where: { applicationId: { in: rows.map((row) => row.application.id) }, item: null },
    select: { applicationId: true, kind: true },
  });
  const kindsByApplication = new Map<string, DocumentKind[]>();
  for (const document of documents) {
    kindsByApplication.set(document.applicationId, [
      ...(kindsByApplication.get(document.applicationId) ?? []),
      document.kind,
    ]);
  }

  const items = rows.map((row) => ({
    applicationId: row.application.id,
    applicationCode: row.application.code,
    applicantName: row.application.fullNameAtApply,
    outcome: row.outcome,
    remark: row.remark,
    locked: row.lockedAt !== null,
    missingDocuments: missingDocumentKinds(intake.track, kindsByApplication.get(row.application.id) ?? []),
  }));
  return buildPage(items, total, filters.page);
}

export interface ProgressStep {
  stage: Stage;
  status: ApplicantStageStatus;
}

export interface MyProgress {
  applicationId: string;
  code: string;
  intakeTitle: string;
  status: string;
  currentStage: Stage;
  rejectedAtStage: Stage | null;
  /** Set when a recruiter cancelled the intake and so withdrew this application; the reason is plain text. */
  cancelled: { reason: string } | null;
  steps: ProgressStep[];
  /** Present once selected or promoted. Never includes rank or scores. */
  offer: { state: string; deadline: string } | null;
  /** Schedule of the stage the applicant is at now; all null means "TBA". */
  schedule: { scheduledOn: string | null; scheduledTime: string | null; venue: string | null } | null;
}

/**
 * The applicant's own progress. Outcomes appear only once the stage is finalized, and
 * only as passed/failed: no scores, remarks, medical values or doctor notes.
 */
export async function getMyProgress(applicationId: string): Promise<MyProgress | null> {
  const applicant = await requireApplicant();
  if (!applicant.profileId) return null;

  const application = await prisma.application.findFirst({
    where: { id: applicationId, applicantId: applicant.profileId },
    select: {
      id: true,
      code: true,
      status: true,
      currentStage: true,
      rejectedAtStage: true,
      withdrawnByCancel: true,
      offerResponse: true,
      offerDeadline: true,
      intake: { select: { title: true, cancelReason: true, stages: { select: { stage: true, finalizedAt: true, scheduledOn: true, scheduledTime: true, venue: true } } } },
      results: { select: { stage: true, outcome: true } },
    },
  });
  if (!application) return null;

  const stageRows = new Map(application.intake.stages.map((row) => [row.stage, row]));
  const outcomes = new Map(application.results.map((row) => [row.stage, row.outcome]));
  const steps = STAGE_ORDER.map((stage) => ({
    stage,
    status: applicantStageStatus({
      stageFinalized: stageRows.get(stage)?.finalizedAt != null,
      outcome: outcomes.get(stage) ?? null,
    }),
  }));

  const currentRow = stageRows.get(application.currentStage);
  const schedule =
    application.status === "IN_PROGRESS" && currentRow
      ? {
          scheduledOn: currentRow.scheduledOn ? dateOnlyToString(currentRow.scheduledOn) : null,
          scheduledTime: currentRow.scheduledTime,
          venue: currentRow.venue,
        }
      : null;

  const offerDeadline = application.offerDeadline ? dateOnlyToString(application.offerDeadline) : null;
  const offerState = effectiveOffer({ offerResponse: application.offerResponse, offerDeadline }, malaysiaToday());

  return {
    applicationId: application.id,
    code: application.code,
    intakeTitle: application.intake.title,
    status: application.status,
    currentStage: application.currentStage,
    rejectedAtStage: application.rejectedAtStage,
    cancelled:
      application.withdrawnByCancel && application.intake.cancelReason
        ? { reason: application.intake.cancelReason }
        : null,
    offer: offerState && offerDeadline ? { state: offerState, deadline: offerDeadline } : null,
    steps,
    schedule,
  };
}

export interface StageResultDetail {
  stage: Stage;
  outcome: ResultOutcome;
  remark: string | null;
  locked: boolean;
  // Measurements, each filled by one stage only. Medical values are sensitive: this
  // detail view is for the recruiter of the applicant's branch and is not for lists.
  aptitudeScore: number | null;
  heightCm: number | null;
  weightKg: number | null;
  fitForService: boolean | null;
  doctorNote: string | null;
  runSeconds: number | null;
  pushUps: number | null;
  sitUps: number | null;
  interviewScore: number | null;
}

export async function getStageResultDetail(applicationId: string, stage: Stage): Promise<StageResultDetail | null> {
  const recruiter = await requireRecruiter();
  const result = await prisma.stageResult.findFirst({
    where: { stage, applicationId, application: { intake: { branch: recruiter.branch } } },
  });
  if (!result) return null;
  return {
    stage: result.stage,
    outcome: result.outcome,
    remark: result.remark,
    locked: result.lockedAt !== null,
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
}
