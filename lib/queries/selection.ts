import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import { effectiveOffer, freePlaces, type ApplicationFacts } from "@/lib/application-rules";
import { intakeSearchWhere } from "@/lib/applicant-search";
import { requireRecruiter } from "@/lib/auth/authz";
import { dateOnlyToString, malaysiaNow, malaysiaToday } from "@/lib/clock";
import { prisma } from "@/lib/db";
import { buildPage, pageParamSchema, pageWindow, type Page } from "@/lib/pagination";
import type { FinalizeBlocker } from "@/lib/pipeline";
import type { RejectionReason, SelectionDecision } from "@/lib/selection";
import { evaluateFinalSelection, selectedPoints } from "@/lib/selection-data";

const searchSchema = z.string().trim().max(80).optional().catch(undefined);

const previewFilterSchema = z.object({
  decision: z.enum(["SELECTED", "REJECTED"]).optional().catch(undefined),
  q: searchSchema,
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

  const counts: Record<SelectionDecision, number> = { SELECTED: 0, REJECTED: 0 };
  for (const decision of evaluation.decisions) counts[decision.decision] += 1;

  // Search filters the rows but keeps each rank from the full ranking
  const matching = filters.q
    ? new Set(
        (
          await prisma.application.findMany({
            where: { intakeId: intake.id, ...intakeSearchWhere(filters.q) },
            select: { id: true },
          })
        ).map((application) => application.id),
      )
    : null;
  const shown = evaluation.decisions
    .filter((decision) => !filters.decision || decision.decision === filters.decision)
    .filter((decision) => !matching || matching.has(decision.id))
    .sort((a, b) => (a.rank ?? Infinity) - (b.rank ?? Infinity) || a.id.localeCompare(b.id));
  const window = pageWindow(filters.page);
  const slice = shown.slice(window.skip, window.skip + window.take);

  const applications = await prisma.application.findMany({
    where: { id: { in: slice.map((decision) => decision.id) } },
    select: { id: true, code: true, fullNameAtApply: true },
  });
  const byId = new Map(applications.map((application) => [application.id, application]));
  const items = slice.map((decision) => ({
    applicationId: decision.id,
    applicationCode: byId.get(decision.id)?.code ?? "",
    // Name only: no IC number, phone, address or medical data.
    applicantName: byId.get(decision.id)?.fullNameAtApply ?? "",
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
  /** Places left empty by declined or lapsed offers. Nobody fills them (no waitlist). */
  freePlaces: number;
}

/** How many of the quota's places are held, for one intake of the recruiter's own branch. */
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
  return { quota: intake.quota, heldPlaces: intake.quota - free, freePlaces: free };
}

const selectionListFilterSchema = z.object({ q: searchSchema, page: pageParamSchema });

export interface SelectionRow {
  applicationId: string;
  applicationCode: string;
  applicantName: string;
  rank: number | null;
  totalPoints: number | null;
  /** PENDING / ACCEPTED / DECLINED / NO_RESPONSE (derived). */
  offer: string | null;
  offerDeadline: string | null;
}

export async function listSelection(intakeId: string, rawFilters: unknown): Promise<Page<SelectionRow> | null> {
  const recruiter = await requireRecruiter();
  const filters = selectionListFilterSchema.parse(rawFilters ?? {});
  const intake = await prisma.intake.findFirst({ where: { id: intakeId, branch: recruiter.branch }, select: { id: true } });
  if (!intake) return null;

  const today = malaysiaToday();
  const where: Prisma.ApplicationWhereInput = { intakeId: intake.id, status: "SELECTED", ...intakeSearchWhere(filters.q) };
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
        fullNameAtApply: true,
      },
    }),
    prisma.application.count({ where }),
  ]);
  const points = await selectedPoints(
    prisma,
    intake.id,
    rows.map((row) => row.id),
  );
  const items = rows.map((row) => {
    const offerDeadline = row.offerDeadline ? dateOnlyToString(row.offerDeadline) : null;
    return {
      applicationId: row.id,
      applicationCode: row.code,
      applicantName: row.fullNameAtApply,
      rank: row.rank,
      totalPoints: points.get(row.id) ?? null,
      offer: effectiveOffer({ offerResponse: row.offerResponse, offerDeadline }, today),
      offerDeadline,
    };
  });
  return buildPage(items, total, filters.page);
}
