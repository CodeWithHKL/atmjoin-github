import { createHash } from "node:crypto";
import type { Track } from "@/generated/prisma/enums";
import type { PhysicalBenchmarkLimits } from "@/lib/outcome";

// All fraction formulas here are PROPOSED assumptions, not confirmed ATM rules.

export interface Weights {
  academic: number;
  aptitude: number;
  physical: number;
  interview: number;
}

function assertNever(value: never): never {
  throw new Error(`Unhandled track: ${String(value)}`);
}

/** Officer and specialist: CGPA / 4.0. Enlistment: full marks, since the minimum education is already enforced. */
export function academicFraction(track: Track, cgpa: number | null): number {
  switch (track) {
    case "OFFICER":
    case "SPECIALIST":
      return cgpa === null ? 0 : clamp01(cgpa / 4);
    case "ENLISTMENT":
      return 1;
    default:
      return assertNever(track);
  }
}

export function aptitudeFraction(score: number): number {
  return clamp01(score / 100);
}

export function interviewFraction(score: number): number {
  return clamp01(score / 100);
}

/** A component can beat its benchmark by at most this factor before it stops earning more. */
const PHYSICAL_CEILING = 1.5;

/**
 * Mean of three ratios against the benchmark, each capped at 1.5x, scaled to 0..1.
 * Meeting a benchmark exactly scores 1/1.5; beating all three by 1.5x or more scores 1.
 * Run is benchmark / actual (faster is better); push-ups and sit-ups are actual / minimum.
 */
export function physicalFraction(
  facts: { runSeconds: number; pushUps: number; sitUps: number },
  benchmark: PhysicalBenchmarkLimits,
): number {
  const ratio = (actual: number, required: number): number =>
    required <= 0 ? PHYSICAL_CEILING : Math.min(PHYSICAL_CEILING, actual / required);
  const run = facts.runSeconds <= 0 ? 0 : Math.min(PHYSICAL_CEILING, benchmark.maxRunSeconds / facts.runSeconds);
  const mean = (run + ratio(facts.pushUps, benchmark.minPushUps) + ratio(facts.sitUps, benchmark.minSitUps)) / 3;
  return clamp01(mean / PHYSICAL_CEILING);
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/** Rounded so floating-point noise can't break ties. */
function points(fraction: number, weight: number): number {
  return Math.round(fraction * weight * 1e6) / 1e6;
}

/**
 * Ranking works on the 2-decimal score the recruiter sees, so two candidates who show the same
 * number are tied and fall through to the aptitude and application-order tie-breaks.
 */
function rankingPoints(value: number): number {
  return Math.round(value * 100) / 100;
}

export interface Candidate {
  id: string;
  /** Application order: the last tie-break. */
  orderNo: number;
  cgpa: number | null;
  aptitudeScore: number | null;
  physical: { runSeconds: number; pushUps: number; sitUps: number } | null;
  interviewScore: number | null;
  interviewPassed: boolean;
  /** Passed Verification, Aptitude, Medical and Physical. */
  passedEarlierStages: boolean;
  benchmark: PhysicalBenchmarkLimits;
}

export type SelectionDecision = "SELECTED" | "WAITLISTED" | "REJECTED";
export type RejectionReason = "FAILED_INTERVIEW" | "INCOMPLETE_RESULTS" | "NOT_RANKED";

export interface ScoredDecision {
  id: string;
  decision: SelectionDecision;
  /** 1-based, only for selected and waitlisted applicants. */
  rank: number | null;
  totalPoints: number;
  aptitudePoints: number;
  reason: RejectionReason | null;
}

export interface SelectionRules {
  track: Track;
  weights: Weights;
  quota: number;
  waitlistDepth: number;
}

/**
 * Final selection, as a pure function of plain data.
 * 1. Anyone who did not pass every stage is rejected.
 * 2. The rest are scored: each area is a 0-1 fraction times the intake's weight.
 *    Medical is pass/fail only and carries no weight.
 * 3. Rank by total points (to 2 decimals), then aptitude points, then application order.
 * 4. Top `quota` are selected, the next `waitlistDepth` waitlisted, the rest rejected.
 *    If the quota exceeds the number of passers, all of them are selected.
 */
export function computeFinalSelection(candidates: readonly Candidate[], rules: SelectionRules): ScoredDecision[] {
  const rejected: ScoredDecision[] = [];
  const scored: { orderNo: number; entry: ScoredDecision }[] = [];

  for (const candidate of candidates) {
    if (!candidate.passedEarlierStages || !candidate.interviewPassed) {
      rejected.push({
        id: candidate.id,
        decision: "REJECTED",
        rank: null,
        totalPoints: 0,
        aptitudePoints: 0,
        reason: candidate.passedEarlierStages ? "FAILED_INTERVIEW" : "INCOMPLETE_RESULTS",
      });
      continue;
    }
    if (candidate.aptitudeScore === null || candidate.physical === null || candidate.interviewScore === null) {
      rejected.push({ id: candidate.id, decision: "REJECTED", rank: null, totalPoints: 0, aptitudePoints: 0, reason: "INCOMPLETE_RESULTS" });
      continue;
    }

    const aptitudePoints = points(aptitudeFraction(candidate.aptitudeScore), rules.weights.aptitude);
    const total =
      points(academicFraction(rules.track, candidate.cgpa), rules.weights.academic) +
      aptitudePoints +
      points(physicalFraction(candidate.physical, candidate.benchmark), rules.weights.physical) +
      points(interviewFraction(candidate.interviewScore), rules.weights.interview);
    scored.push({
      orderNo: candidate.orderNo,
      entry: {
        id: candidate.id,
        decision: "REJECTED",
        rank: null,
        totalPoints: rankingPoints(total),
        aptitudePoints: rankingPoints(aptitudePoints),
        reason: "NOT_RANKED",
      },
    });
  }

  scored.sort(
    (a, b) =>
      b.entry.totalPoints - a.entry.totalPoints ||
      b.entry.aptitudePoints - a.entry.aptitudePoints ||
      a.orderNo - b.orderNo,
  );

  const ranked = scored.map(({ entry }, index): ScoredDecision => {
    const rank = index + 1;
    if (rank <= rules.quota) return { ...entry, decision: "SELECTED", rank, reason: null };
    if (rank <= rules.quota + rules.waitlistDepth) return { ...entry, decision: "WAITLISTED", rank, reason: null };
    return entry;
  });
  return [...ranked, ...rejected];
}

/** Identifies a proposed result, so confirming can detect that it changed since the preview. */
export function selectionFingerprint(decisions: readonly ScoredDecision[]): string {
  const canonical = [...decisions]
    .sort((a, b) => a.id.localeCompare(b.id))
    .map((decision) => `${decision.id}:${decision.decision}:${decision.rank ?? "-"}:${decision.totalPoints}`)
    .join("|");
  return createHash("sha256").update(canonical).digest("hex");
}
