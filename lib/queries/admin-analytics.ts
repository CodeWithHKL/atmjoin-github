import type { ApplicationStatus, Branch, IntakeStatus, OfferResponse, ResultOutcome, Stage } from "@/generated/prisma/enums";
import {
  buildFunnel,
  buildRejections,
  dailySeries,
  mergeDailySeries,
  summarizeApplications,
  type ApplicationCountRow,
  type ApplicationSummary,
  type DailyPoint,
  type FunnelStage,
  type MergedDailyRow,
  type RejectionPoint,
} from "@/lib/analytics";
import { requireRole } from "@/lib/auth/authz";
import { parseBranchSelection } from "@/lib/branch-selection";
import { malaysiaToday, systemClock, type Clock } from "@/lib/clock";
import { TIME_ZONE } from "@/lib/config";
import { prisma } from "@/lib/db";
import { parseTrackSelection, selectedTracks, type TrackSelection } from "@/lib/track-selection";
import { currentMalaysiaYear, parseYearSelection, yearRange, type YearSelection } from "@/lib/year-selection";

// Aggregates only: no name, IC number, score or medical value is selected anywhere in this file.

export interface BranchSlice {
  branch: Branch;
  intakesByStatus: Record<IntakeStatus, number>;
  /** Places on intakes that have been published (drafts are not counted). */
  quota: number;
  applications: ApplicationSummary;
  funnel: FunnelStage[];
  rejections: { point: RejectionPoint; count: number }[];
  daily: DailyPoint[];
}

export interface AdminAnalytics {
  selected: Branch[];
  /** The year shown (Malaysia time, by the year the intake opened), or every year. */
  year: YearSelection;
  /** The track shown, or every track. */
  track: TrackSelection;
  /** Every year in which an intake opened, plus the current one and the one shown, newest first. */
  years: number[];
  slices: BranchSlice[];
  /** Running application totals per branch on shared days, for the comparison line chart. */
  dailyMerged: MergedDailyRow<Branch>[];
}

interface ApplicationGroup {
  branch: Branch;
  status: ApplicationStatus;
  offerResponse: OfferResponse | null;
  deadline: string | null;
  count: number;
}

/**
 * Analytics for the chosen branches and year (every branch and the current year by default). An intake belongs to
 * the year it opens in. Super admin only; recruiters and applicants are refused.
 */
export async function getAdminAnalytics(
  filters: { branches?: unknown; year?: unknown; track?: unknown } = {},
  clock: Clock = systemClock,
): Promise<AdminAnalytics> {
  await requireRole("super_admin");
  const selected = parseBranchSelection(filters.branches);
  const today = malaysiaToday(clock);
  const thisYear = currentMalaysiaYear(clock);
  const year = parseYearSelection(filters.year, thisYear);
  const { start, end } = yearRange(year);
  const track = parseTrackSelection(filters.track);
  const tracks = selectedTracks(track);

  const intakeRows = await prisma.$queryRaw<{ branch: Branch; status: IntakeStatus; count: number; quota: number }[]>`
    SELECT i.branch, i.status, COUNT(*)::int AS count, COALESCE(SUM(i.quota), 0)::int AS quota
    FROM "Intake" i
    WHERE i.branch::text = ANY(${selected}::text[]) AND i."opensAt" >= ${start} AND i."opensAt" < ${end} AND i.track::text = ANY(${tracks}::text[])
    GROUP BY i.branch, i.status`;
  const applicationRows = await prisma.$queryRaw<ApplicationGroup[]>`
    SELECT i.branch, a.status, a."offerResponse", a."offerDeadline"::text AS deadline, COUNT(*)::int AS count
    FROM "Application" a JOIN "Intake" i ON i.id = a."intakeId"
    WHERE i.branch::text = ANY(${selected}::text[]) AND i."opensAt" >= ${start} AND i."opensAt" < ${end} AND i.track::text = ANY(${tracks}::text[])
    GROUP BY i.branch, a.status, a."offerResponse", a."offerDeadline"`;
  // Withdrawn applicants left on their own, so they are not part of the stage funnel.
  const outcomeRows = await prisma.$queryRaw<{ branch: Branch; stage: Stage; outcome: ResultOutcome; count: number }[]>`
    SELECT i.branch, r.stage, r.outcome, COUNT(*)::int AS count
    FROM "StageResult" r
    JOIN "Application" a ON a.id = r."applicationId"
    JOIN "Intake" i ON i.id = a."intakeId"
    WHERE i.branch::text = ANY(${selected}::text[]) AND a.status <> 'WITHDRAWN'
      AND i."opensAt" >= ${start} AND i."opensAt" < ${end} AND i.track::text = ANY(${tracks}::text[])
    GROUP BY i.branch, r.stage, r.outcome`;
  const rejectionRows = await prisma.$queryRaw<{ branch: Branch; stage: Stage | null; count: number }[]>`
    SELECT i.branch, a."rejectedAtStage" AS stage, COUNT(*)::int AS count
    FROM "Application" a JOIN "Intake" i ON i.id = a."intakeId"
    WHERE i.branch::text = ANY(${selected}::text[]) AND a.status = 'REJECTED'
      AND i."opensAt" >= ${start} AND i."opensAt" < ${end} AND i.track::text = ANY(${tracks}::text[])
    GROUP BY i.branch, a."rejectedAtStage"`;
  const dayRows = await prisma.$queryRaw<{ branch: Branch; day: string; count: number }[]>`
    SELECT i.branch, to_char(((a."appliedAt" AT TIME ZONE 'UTC') AT TIME ZONE ${TIME_ZONE})::date, 'YYYY-MM-DD') AS day, COUNT(*)::int AS count
    FROM "Application" a JOIN "Intake" i ON i.id = a."intakeId"
    WHERE i.branch::text = ANY(${selected}::text[]) AND i."opensAt" >= ${start} AND i."opensAt" < ${end} AND i.track::text = ANY(${tracks}::text[])
    GROUP BY i.branch, 2 ORDER BY 2`;

  // Years to offer in the picker: any year an intake opened in (all branches), and always this year
  const yearRows = await prisma.$queryRaw<{ year: number }[]>`
    SELECT DISTINCT EXTRACT(YEAR FROM i."opensAt" AT TIME ZONE ${TIME_ZONE})::int AS year FROM "Intake" i`;
  // The year in the URL is listed too, so the dropdown never shows a different year from the one on the page
  const years = [...new Set([thisYear, ...(year === "all" ? [] : [year]), ...yearRows.map((row) => row.year)])].sort(
    (a, b) => b - a,
  );

  const slices = selected.map((branch): BranchSlice => {
    const intakesByStatus: Record<IntakeStatus, number> = { DRAFT: 0, PUBLISHED: 0, COMPLETED: 0, CANCELLED: 0 };
    let quota = 0;
    for (const row of intakeRows) {
      if (row.branch !== branch) continue;
      intakesByStatus[row.status] = row.count;
      if (row.status !== "DRAFT") quota += row.quota;
    }
    const countRows: ApplicationCountRow[] = applicationRows
      .filter((row) => row.branch === branch)
      .map((row) => ({
        status: row.status,
        offerResponse: row.offerResponse,
        offerDeadline: row.deadline,
        count: row.count,
      }));
    return {
      branch,
      intakesByStatus,
      quota,
      applications: summarizeApplications(countRows, today),
      funnel: buildFunnel(outcomeRows.filter((row) => row.branch === branch)),
      rejections: buildRejections(rejectionRows.filter((row) => row.branch === branch)),
      daily: dailySeries(
        dayRows.filter((row) => row.branch === branch),
        today,
      ),
    };
  });

  const dailyByBranch = Object.fromEntries(slices.map((slice) => [slice.branch, slice.daily])) as Record<Branch, DailyPoint[]>;
  return { selected, year, track, years, slices, dailyMerged: mergeDailySeries(dailyByBranch) };
}
