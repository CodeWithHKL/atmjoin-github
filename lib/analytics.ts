import type { ApplicationStatus, OfferResponse, ResultOutcome, Stage } from "@/generated/prisma/enums";
import { addDays } from "@/lib/clock";
import { effectiveOffer } from "@/lib/application-rules";
import { STAGE_ORDER } from "@/lib/pipeline";

// Pure aggregation over counts the queries have already grouped. Nothing here sees a person.

export type OfferState = OfferResponse | "NO_RESPONSE";

export interface ApplicationCountRow {
  status: ApplicationStatus;
  offerResponse: OfferResponse | null;
  /** YYYY-MM-DD */
  offerDeadline: string | null;
  count: number;
}

export interface ApplicationSummary {
  total: number;
  byStatus: Record<ApplicationStatus, number>;
  /** Offer states of SELECTED applications. NO_RESPONSE is derived from the deadline. */
  offers: Record<OfferState, number>;
  /** SELECTED applications whose offer is PENDING or ACCEPTED: the places currently taken. */
  placesHeld: number;
}

export function emptyStatusCounts(): Record<ApplicationStatus, number> {
  return { IN_PROGRESS: 0, SELECTED: 0, WAITLISTED: 0, REJECTED: 0, WITHDRAWN: 0 };
}

export function emptyOfferCounts(): Record<OfferState, number> {
  return { PENDING: 0, ACCEPTED: 0, DECLINED: 0, NO_RESPONSE: 0 };
}

export function summarizeApplications(rows: readonly ApplicationCountRow[], today: string): ApplicationSummary {
  const summary: ApplicationSummary = {
    total: 0,
    byStatus: emptyStatusCounts(),
    offers: emptyOfferCounts(),
    placesHeld: 0,
  };
  for (const row of rows) {
    summary.total += row.count;
    summary.byStatus[row.status] += row.count;
    if (row.status !== "SELECTED") continue;
    const offer = effectiveOffer({ offerResponse: row.offerResponse, offerDeadline: row.offerDeadline }, today);
    if (offer === null) continue;
    summary.offers[offer] += row.count;
    if (offer === "PENDING" || offer === "ACCEPTED") summary.placesHeld += row.count;
  }
  return summary;
}

export interface StageOutcomeCount {
  stage: Stage;
  outcome: ResultOutcome;
  count: number;
}

export interface FunnelStage {
  stage: Stage;
  /** Applicants who have a result at this stage, i.e. who reached it. */
  reached: number;
  outcomes: Record<ResultOutcome, number>;
  /** Passed out of those decided (passed or failed). Null until anyone is decided. */
  passRate: number | null;
}

export function buildFunnel(rows: readonly StageOutcomeCount[]): FunnelStage[] {
  return STAGE_ORDER.map((stage) => {
    const outcomes: Record<ResultOutcome, number> = { PENDING: 0, PASSED: 0, FAILED: 0, FLAGGED: 0 };
    for (const row of rows) if (row.stage === stage) outcomes[row.outcome] += row.count;
    const decided = outcomes.PASSED + outcomes.FAILED;
    return {
      stage,
      reached: outcomes.PENDING + outcomes.PASSED + outcomes.FAILED + outcomes.FLAGGED,
      outcomes,
      passRate: decided === 0 ? null : outcomes.PASSED / decided,
    };
  });
}

/** A rejection with no recorded stage happens at final selection (not ranked high enough). */
export type RejectionPoint = Stage | "FINAL_SELECTION";

export const REJECTION_ORDER: readonly RejectionPoint[] = [...STAGE_ORDER, "FINAL_SELECTION"];

export function buildRejections(
  rows: readonly { stage: Stage | null; count: number }[],
): { point: RejectionPoint; count: number }[] {
  return REJECTION_ORDER.map((point) => ({
    point,
    count: rows
      .filter((row) => (row.stage ?? "FINAL_SELECTION") === point)
      .reduce((sum, row) => sum + row.count, 0),
  }));
}

export interface DailyPoint {
  /** YYYY-MM-DD, Malaysia calendar day */
  day: string;
  count: number;
  cumulative: number;
}

const MAX_DAYS = 366;

/**
 * Applications per Malaysia day from the first application to endDay, with empty days filled in
 * so the line does not skip them. Capped to the most recent year so a long-running intake stays readable.
 */
export function dailySeries(rows: readonly { day: string; count: number }[], endDay: string): DailyPoint[] {
  if (rows.length === 0) return [];
  const byDay = new Map(rows.map((row) => [row.day, row.count]));
  const first = rows.reduce((earliest, row) => (row.day < earliest ? row.day : earliest), rows[0].day);
  const last = rows.reduce((latest, row) => (row.day > latest ? row.day : latest), rows[0].day);
  const end = endDay > last ? endDay : last;

  const points: DailyPoint[] = [];
  let cumulative = 0;
  for (let day = first; day <= end && points.length < 10_000; day = addDays(day, 1)) {
    const count = byDay.get(day) ?? 0;
    cumulative += count;
    points.push({ day, count, cumulative });
  }
  return points.slice(-MAX_DAYS);
}

export type MergedDailyRow<K extends string> = { day: string } & Record<K, number>;

/**
 * Lines for several groups (branches) on one shared set of days. Each group's running total starts
 * at 0 before its first application and carries on flat after its last, so the lines stay comparable.
 */
export function mergeDailySeries<K extends string>(series: Record<K, readonly DailyPoint[]>): MergedDailyRow<K>[] {
  const keys = Object.keys(series) as K[];
  const days = keys.flatMap((key) => series[key].map((point) => point.day));
  if (days.length === 0) return [];
  const first = days.reduce((a, b) => (a < b ? a : b));
  const last = days.reduce((a, b) => (a > b ? a : b));
  const cumulative = new Map(keys.map((key) => [key, new Map(series[key].map((point) => [point.day, point.cumulative]))]));

  const carried = Object.fromEntries(keys.map((key) => [key, 0])) as Record<K, number>;
  const rows: MergedDailyRow<K>[] = [];
  for (let day = first; day <= last && rows.length < 10_000; day = addDays(day, 1)) {
    for (const key of keys) carried[key] = cumulative.get(key)?.get(day) ?? carried[key];
    rows.push({ day, ...carried });
  }
  return rows.slice(-MAX_DAYS);
}
