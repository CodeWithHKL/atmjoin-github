import { z } from "zod";
import { ApplicationStatus } from "@/generated/prisma/enums";
import type { Prisma } from "@/generated/prisma/client";
import { effectiveOffer, freePlaces, type ApplicationFacts } from "@/lib/application-rules";
import { requireRecruiter } from "@/lib/auth/authz";
import { dateOnlyToString, malaysiaNow, malaysiaToday } from "@/lib/clock";
import { prisma } from "@/lib/db";
import { buildPage, pageParamSchema, pageWindow, type Page } from "@/lib/pagination";
import type { FinalizeBlocker } from "@/lib/pipeline";
import type { RejectionReason, SelectionDecision } from "@/lib/selection";
import { evaluateFinalSelection } from "@/lib/selection-data";

const previewFilterSchema = z.object({
  decision: z.enum(["SELECTED", "WAITLISTED", "REJECTED"]).optional().catch(undefined),
  page: pageParamSchema,
});

export interface PreviewRow {
  applicationId: string;
  applicationCode: string;
  applicantName: string;
  decision: SelectionDecision;
  rank: number | null;
  totalPoints: number;
  reason: RejectionReason | null;
}

export type SelectionPreview =
  | { ok: false; blockers: FinalizeBlocker[] }
  | {
      ok: true;
      /** Pass this back to confirm. The confirm step recomputes and refuses if it differs. */
      fingerprint: string;
      counts: Record<SelectionDecision, number>;
      rows: Page<PreviewRow>;
    };

/** The proposed selection for review. Computes only: nothing is written. Null if not the recruiter's intake. */
export async function previewFinalSelection(intakeId: string, rawFilters: unknown): Promise<SelectionPreview | null> {
  const recruiter = await requireRecruiter();
  const filters = previewFilterSchema.parse(rawFilters ?? {});
  const intake = await prisma.intake.findFirst({ where: { id: intakeId, branch: recruiter.branch }, select: { id: true } });
  if (!intake) return null;

  const evaluation = await evaluateFinalSelection(prisma, intake.id, malaysiaNow());
  if (!("decisions" in evaluation)) return { ok: false, blockers: evaluation.blockers };

  const counts: Record<SelectionDecision, number> = { SELECTED: 0, WAITLISTED: 0, REJECTED: 0 };
  for (const decision of evaluation.decisions) counts[decision.decision] += 1;

  const shown = evaluation.decisions
    .filter((decision) => !filters.decision || decision.decision === filters.decision)
    .sort((a, b) => (a.rank ?? Infinity) - (b.rank ?? Infinity) || a.id.localeCompare(b.id));
  const window = pageWindow(filters.page);
  const slice = shown.slice(window.skip, window.skip + window.take);

  const applications = await prisma.application.findMany({
    where: { id: { in: slice.map((decision) => decision.id) } },
    select: { id: true, code: true, applicant: { select: { fullName: true } } },
  });
  const byId = new Map(applications.map((application) => [application.id, application]));
  const items = slice.map((decision) => ({
    applicationId: decision.id,
    applicationCode: byId.get(decision.id)?.code ?? "",
    // Name only: no IC number, phone, address or medical data.
    applicantName: byId.get(decision.id)?.applicant.fullName ?? "",
    decision: decision.decision,
    rank: decision.rank,
    totalPoints: decision.totalPoints,
    reason: decision.reason,
  }));
  return { ok: true, fingerprint: evaluation.fingerprint, counts, rows: buildPage(items, shown.length, filters.page) };
}

export interface SelectionSummary {
  quota: number;
  heldPlaces: number;
  freePlaces: number;
  waitlisted: number;
  /** The next applicant a recruiter would promote, if any. */
  nextWaitlistedId: string | null;
}

/** Places and waitlist state for one intake of the recruiter's own branch. */
export async function getSelectionSummary(intakeId: string): Promise<SelectionSummary | null> {
  const recruiter = await requireRecruiter();
  const intake = await prisma.intake.findFirst({
    where: { id: intakeId, branch: recruiter.branch },
    select: { id: true, quota: true },
  });
  if (!intake) return null;

  const today = malaysiaToday();
  const selected = await prisma.application.findMany({
    where: { intakeId: intake.id, status: "SELECTED" },
    select: { status: true, currentStage: true, offerResponse: true, offerDeadline: true },
  });
  const facts: ApplicationFacts[] = selected.map((row) => ({
    ...row,
    offerDeadline: row.offerDeadline ? dateOnlyToString(row.offerDeadline) : null,
  }));
  const free = freePlaces(facts, intake.quota, today);

  const waitlist = await prisma.application.findMany({
    where: { intakeId: intake.id, status: "WAITLISTED" },
    orderBy: { rank: "asc" },
    select: { id: true },
    take: 1,
  });
  const waitlisted = await prisma.application.count({ where: { intakeId: intake.id, status: "WAITLISTED" } });
  return {
    quota: intake.quota,
    heldPlaces: intake.quota - free,
    freePlaces: free,
    waitlisted,
    nextWaitlistedId: waitlist[0]?.id ?? null,
  };
}

const selectionListFilterSchema = z.object({
  status: z.enum([ApplicationStatus.SELECTED, ApplicationStatus.WAITLISTED]).default("SELECTED").catch("SELECTED"),
  page: pageParamSchema,
});

export interface SelectionRow {
  applicationId: string;
  applicationCode: string;
  applicantName: string;
  rank: number | null;
  /** PENDING / ACCEPTED / DECLINED / NO_RESPONSE (derived), or null while waitlisted. */
  offer: string | null;
  offerDeadline: string | null;
}

export async function listSelection(intakeId: string, rawFilters: unknown): Promise<Page<SelectionRow> | null> {
  const recruiter = await requireRecruiter();
  const filters = selectionListFilterSchema.parse(rawFilters ?? {});
  const intake = await prisma.intake.findFirst({ where: { id: intakeId, branch: recruiter.branch }, select: { id: true } });
  if (!intake) return null;

  const today = malaysiaToday();
  const where: Prisma.ApplicationWhereInput = { intakeId: intake.id, status: filters.status };
  const [rows, total] = await Promise.all([
    prisma.application.findMany({
      where,
      orderBy: [{ rank: "asc" }, { id: "asc" }],
      ...pageWindow(filters.page),
      select: {
        id: true,
        code: true,
        rank: true,
        offerResponse: true,
        offerDeadline: true,
        applicant: { select: { fullName: true } },
      },
    }),
    prisma.application.count({ where }),
  ]);
  const items = rows.map((row) => {
    const offerDeadline = row.offerDeadline ? dateOnlyToString(row.offerDeadline) : null;
    return {
      applicationId: row.id,
      applicationCode: row.code,
      applicantName: row.applicant.fullName,
      rank: row.rank,
      offer: effectiveOffer({ offerResponse: row.offerResponse, offerDeadline }, today),
      offerDeadline,
    };
  });
  return buildPage(items, total, filters.page);
}
