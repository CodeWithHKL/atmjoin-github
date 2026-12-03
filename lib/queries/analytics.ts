import { z } from "zod";
import type { ApplicationStatus, IntakeStatus, OfferResponse, ResultOutcome, Stage } from "@/generated/prisma/enums";
import { requireRecruiter } from "@/lib/auth/authz";
import {
  buildFunnel,
  buildRejections,
  dailySeries,
  summarizeApplications,
  type ApplicationCountRow,
  type ApplicationSummary,
  type DailyPoint,
  type FunnelStage,
  type RejectionPoint,
} from "@/lib/analytics";
import { malaysiaToday, toMalaysiaDateTime, systemClock, type Clock } from "@/lib/clock";
import { TIME_ZONE } from "@/lib/config";
import { prisma } from "@/lib/db";
import { buildPage, pageParamSchema, pageWindow, type Page } from "@/lib/pagination";
import { currentMalaysiaYear, parseYearSelection, yearRange, type YearSelection } from "@/lib/year-selection";

// Counts only. No names, IC numbers, scores or medical data are selected anywhere in this file, and every
// query is scoped to the signed-in recruiter's own branch.

interface ApplicationGroupRow {
  status: ApplicationStatus;
  offerResponse: OfferResponse | null;
  deadline: string | null;
  count: number;
}

const toCountRow = (row: ApplicationGroupRow): ApplicationCountRow => ({
  status: row.status,
  offerResponse: row.offerResponse,
  offerDeadline: row.deadline,
  count: row.count,
});

export interface IntakeAnalytics {
  intake: {
    id: string;
    code: string;
    title: string;
    status: IntakeStatus;
    quota: number;
    /** Malaysia wall-clock YYYY-MM-DDTHH:mm */
    opensAt: string;
    closesAt: string;
  };
  applications: ApplicationSummary;
  funnel: FunnelStage[];
  rejections: { point: RejectionPoint; count: number }[];
  daily: DailyPoint[];
}

/** Analytics for one intake of the recruiter's own branch, or null if it is not theirs. */
export async function getIntakeAnalytics(intakeId: string, clock: Clock = systemClock): Promise<IntakeAnalytics | null> {
  const recruiter = await requireRecruiter();
  const intake = await prisma.intake.findFirst({
    where: { id: intakeId, branch: recruiter.branch },
    select: { id: true, code: true, title: true, status: true, quota: true, opensAt: true, closesAt: true },
  });
  if (!intake) return null;
  const today = malaysiaToday(clock);

  const applications = await prisma.$queryRaw<ApplicationGroupRow[]>`
    SELECT a.status, a."offerResponse", a."offerDeadline"::text AS deadline, COUNT(*)::int AS count
    FROM "Application" a WHERE a."intakeId" = ${intake.id}
    GROUP BY a.status, a."offerResponse", a."offerDeadline"`;
  // Withdrawn applicants left on their own, so they are not part of the pipeline funnel.
  const outcomes = await prisma.$queryRaw<{ stage: Stage; outcome: ResultOutcome; count: number }[]>`
    SELECT r.stage, r.outcome, COUNT(*)::int AS count
    FROM "StageResult" r JOIN "Application" a ON a.id = r."applicationId"
    WHERE a."intakeId" = ${intake.id} AND a.status <> 'WITHDRAWN'
    GROUP BY r.stage, r.outcome`;
  const rejections = await prisma.$queryRaw<{ stage: Stage | null; count: number }[]>`
    SELECT a."rejectedAtStage" AS stage, COUNT(*)::int AS count
    FROM "Application" a WHERE a."intakeId" = ${intake.id} AND a.status = 'REJECTED'
    GROUP BY a."rejectedAtStage"`;
  const days = await prisma.$queryRaw<{ day: string; count: number }[]>`
    SELECT to_char(((a."appliedAt" AT TIME ZONE 'UTC') AT TIME ZONE ${TIME_ZONE})::date, 'YYYY-MM-DD') AS day, COUNT(*)::int AS count
    FROM "Application" a WHERE a."intakeId" = ${intake.id}
    GROUP BY 1 ORDER BY 1`;

  return {
    intake: {
      id: intake.id,
      code: intake.code,
      title: intake.title,
      status: intake.status,
      quota: intake.quota,
      opensAt: toMalaysiaDateTime(intake.opensAt),
      closesAt: toMalaysiaDateTime(intake.closesAt),
    },
    applications: summarizeApplications(applications.map(toCountRow), today),
    funnel: buildFunnel(outcomes),
    rejections: buildRejections(rejections),
    daily: dailySeries(days, today),
  };
}

export const branchAnalyticsFilterSchema = z.object({ page: pageParamSchema, year: z.unknown().optional() });

export interface BranchIntakeAnalyticsRow {
  id: string;
  code: string;
  title: string;
  status: IntakeStatus;
  quota: number;
  applications: number;
  selected: number;
  placesHeld: number;
  acceptedOffers: number;
}

export interface BranchAnalytics {
  /** The year shown (Malaysia time, by the year the intake opened), or every year. */
  year: YearSelection;
  /** Every year in which one of the branch's intakes opened, plus the current one and the one shown, newest first. */
  years: number[];
  intakesByStatus: Record<IntakeStatus, number>;
  /** Every application of the branch, all intakes. */
  applications: ApplicationSummary;
  rejections: { point: RejectionPoint; count: number }[];
  daily: DailyPoint[];
  /** One page of the branch's intakes opened in the year, newest first. */
  intakes: Page<BranchIntakeAnalyticsRow>;
}

/**
 * Analytics across the recruiter's own branch for one year (the current one by default), never another branch.
 * An intake belongs to the year it opens in, and all its applications, results and offers follow it, the same rule
 * as the super admin's metrics.
 */
export async function getBranchAnalytics(rawFilters: unknown, clock: Clock = systemClock): Promise<BranchAnalytics> {
  const recruiter = await requireRecruiter();
  const filters = branchAnalyticsFilterSchema.parse(rawFilters ?? {});
  const branch = recruiter.branch;
  const today = malaysiaToday(clock);
  const pageSize = 10;
  const thisYear = currentMalaysiaYear(clock);
  const year = parseYearSelection(filters.year, thisYear);
  const { start, end } = yearRange(year);

  const statusRows = await prisma.$queryRaw<{ status: IntakeStatus; count: number }[]>`
    SELECT i.status, COUNT(*)::int AS count FROM "Intake" i
    WHERE i.branch = ${branch}::"Branch" AND i."opensAt" >= ${start} AND i."opensAt" < ${end}
    GROUP BY i.status`;
  const intakesByStatus: Record<IntakeStatus, number> = { DRAFT: 0, PUBLISHED: 0, COMPLETED: 0, CANCELLED: 0 };
  for (const row of statusRows) intakesByStatus[row.status] = row.count;

  const applications = await prisma.$queryRaw<ApplicationGroupRow[]>`
    SELECT a.status, a."offerResponse", a."offerDeadline"::text AS deadline, COUNT(*)::int AS count
    FROM "Application" a JOIN "Intake" i ON i.id = a."intakeId"
    WHERE i.branch = ${branch}::"Branch" AND i."opensAt" >= ${start} AND i."opensAt" < ${end}
    GROUP BY a.status, a."offerResponse", a."offerDeadline"`;
  const rejections = await prisma.$queryRaw<{ stage: Stage | null; count: number }[]>`
    SELECT a."rejectedAtStage" AS stage, COUNT(*)::int AS count
    FROM "Application" a JOIN "Intake" i ON i.id = a."intakeId"
    WHERE i.branch = ${branch}::"Branch" AND a.status = 'REJECTED' AND i."opensAt" >= ${start} AND i."opensAt" < ${end}
    GROUP BY a."rejectedAtStage"`;
  const days = await prisma.$queryRaw<{ day: string; count: number }[]>`
    SELECT to_char(((a."appliedAt" AT TIME ZONE 'UTC') AT TIME ZONE ${TIME_ZONE})::date, 'YYYY-MM-DD') AS day, COUNT(*)::int AS count
    FROM "Application" a JOIN "Intake" i ON i.id = a."intakeId"
    WHERE i.branch = ${branch}::"Branch" AND i."opensAt" >= ${start} AND i."opensAt" < ${end}
    GROUP BY 1 ORDER BY 1`;

  // Years to offer in the picker: any year one of the branch's intakes opened in, and always this year
  const yearRows = await prisma.$queryRaw<{ year: number }[]>`
    SELECT DISTINCT EXTRACT(YEAR FROM i."opensAt" AT TIME ZONE ${TIME_ZONE})::int AS year
    FROM "Intake" i WHERE i.branch = ${branch}::"Branch"`;
  // The year in the URL is listed too, so the dropdown never shows a different year from the one on the page
  const years = [...new Set([thisYear, ...(year === "all" ? [] : [year]), ...yearRows.map((row) => row.year)])].sort(
    (a, b) => b - a,
  );

  const total = intakesByStatus.DRAFT + intakesByStatus.PUBLISHED + intakesByStatus.COMPLETED + intakesByStatus.CANCELLED;
  const page = await prisma.intake.findMany({
    where: { branch, opensAt: { gte: start, lt: end } },
    orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    ...pageWindow(filters.page, pageSize),
    select: { id: true, code: true, title: true, status: true, quota: true },
  });
  const ids = page.map((row) => row.id);
  const perIntake = ids.length
    ? await prisma.$queryRaw<(ApplicationGroupRow & { intakeId: string })[]>`
        SELECT a."intakeId", a.status, a."offerResponse", a."offerDeadline"::text AS deadline, COUNT(*)::int AS count
        FROM "Application" a WHERE a."intakeId" = ANY(${ids}::text[])
        GROUP BY a."intakeId", a.status, a."offerResponse", a."offerDeadline"`
    : [];

  const rows = page.map((row): BranchIntakeAnalyticsRow => {
    const summary = summarizeApplications(
      perIntake.filter((entry) => entry.intakeId === row.id).map(toCountRow),
      today,
    );
    return {
      ...row,
      applications: summary.total,
      selected: summary.byStatus.SELECTED,
      placesHeld: summary.placesHeld,
      acceptedOffers: summary.offers.ACCEPTED,
    };
  });

  return {
    year,
    years,
    intakesByStatus,
    applications: summarizeApplications(applications.map(toCountRow), today),
    rejections: buildRejections(rejections),
    daily: dailySeries(days, today),
    intakes: buildPage(rows, total, filters.page, pageSize),
  };
}
