import { Branch, EducationLevel, Track } from "@/generated/prisma/enums";
import { defaultMaxAge, meetsEducation, trackEducationRule } from "./track-rules";

// Find Your Fit: a public quiz that suggests a branch and a track. Nothing is stored.
// PROPOSED throughout: the questions, points and thresholds are the project's own, not ATM criteria.

/** PROPOSED: the minimum age and CGPA most intakes use (the seed defaults). An intake may set its own. */
export const FIT_MIN_AGE = 18;
export const FIT_MIN_CGPA = 2.5;

export const AGE_GROUPS = ["UNDER_18", "18_25", "26_30", "31_35", "OVER_35"] as const;
export type AgeGroup = (typeof AGE_GROUPS)[number];

// The bands line up with the track limits (25, 30, 35), so a band is either inside a limit or past it.
const AGE_BAND: Record<AgeGroup, { min: number; max: number }> = {
  UNDER_18: { min: 0, max: FIT_MIN_AGE - 1 },
  "18_25": { min: 18, max: 25 },
  "26_30": { min: 26, max: 30 },
  "31_35": { min: 31, max: 35 },
  OVER_35: { min: 36, max: Number.POSITIVE_INFINITY },
};

export type CgpaBand = "BELOW" | "AT_OR_ABOVE";

export const FIT_BRANCHES: readonly Branch[] = [Branch.ARMY, Branch.NAVY, Branch.AIR_FORCE];
export const FIT_TRACKS: readonly Track[] = [Track.OFFICER, Track.ENLISTMENT, Track.SPECIALIST];

type BranchPoints = Partial<Record<Branch, number>>;

export interface FitOption {
  id: string;
  points: BranchPoints;
}

export interface FitBranchQuestion {
  id: string;
  /** How many options may be picked; 1 means single choice. */
  maxPicks: number;
  /** A tie between branches goes to the branch this question favours most for the picks made. */
  tieBreaker?: boolean;
  options: readonly FitOption[];
}

// Ids only; the question and option text live in the message catalogue under the same ids.
export const FIT_BRANCH_QUESTIONS: readonly FitBranchQuestion[] = [
  {
    id: "workplace",
    maxPicks: 1,
    tieBreaker: true,
    options: [
      { id: "land", points: { ARMY: 2 } },
      { id: "sea", points: { NAVY: 2 } },
      { id: "air", points: { AIR_FORCE: 2 } },
      { id: "unsure", points: { ARMY: 1, NAVY: 1, AIR_FORCE: 1 } },
    ],
  },
  {
    id: "interests",
    maxPicks: 2,
    options: [
      { id: "outdoor", points: { ARMY: 2 } },
      { id: "ships", points: { NAVY: 2 } },
      { id: "aviation", points: { AIR_FORCE: 2 } },
      { id: "engineering", points: { NAVY: 1, AIR_FORCE: 1 } },
      { id: "electronics", points: { AIR_FORCE: 1, NAVY: 1 } },
      { id: "logistics", points: { ARMY: 1, NAVY: 1 } },
    ],
  },
  {
    id: "timeAway",
    maxPicks: 1,
    options: [
      { id: "weeksAtSea", points: { NAVY: 2 } },
      { id: "fieldCamp", points: { ARMY: 2 } },
      { id: "backToBase", points: { AIR_FORCE: 2 } },
    ],
  },
  {
    id: "team",
    maxPicks: 1,
    options: [
      { id: "largeGround", points: { ARMY: 2 } },
      { id: "tightCrew", points: { NAVY: 2 } },
      { id: "specialistTeam", points: { AIR_FORCE: 2 } },
    ],
  },
];

export interface FitAnswers {
  ageGroup: AgeGroup;
  education: EducationLevel;
  /** Only asked for a degree; ignored otherwise. */
  cgpa: CgpaBand | null;
  preferredTrack: Track;
  /** Picked option ids per branch question id. */
  branchPicks: Readonly<Record<string, readonly string[]>>;
}

export type TrackBlocker = "TOO_YOUNG" | "TOO_OLD" | "EDUCATION" | "CGPA";

export interface TrackFit {
  track: Track;
  eligible: boolean;
  blockers: TrackBlocker[];
}

export interface BranchFit {
  branch: Branch;
  points: number;
  maxPoints: number;
  /** 0 to 100, rounded: how well the answers match, not a chance of selection. */
  percent: number;
}

export interface FitResult {
  /** Best match first. */
  branches: BranchFit[];
  tracks: TrackFit[];
  /** The preferred track if eligible, otherwise the first eligible track; null when none fits. */
  suggestedTrack: Track | null;
  preferredTrackEligible: boolean;
}

export function trackFit(track: Track, answers: Pick<FitAnswers, "ageGroup" | "education" | "cgpa">): TrackFit {
  const blockers: TrackBlocker[] = [];
  const band = AGE_BAND[answers.ageGroup];
  if (band.max < FIT_MIN_AGE) blockers.push("TOO_YOUNG");
  if (band.min > defaultMaxAge(track)) blockers.push("TOO_OLD");

  const rule = trackEducationRule(track);
  // The lowest minimum a track allows is the most generous an intake can be.
  const lowest = rule.allowedMinimums[0];
  if (!meetsEducation(answers.education, lowest)) {
    blockers.push("EDUCATION");
  } else if (rule.requiresCgpa && answers.cgpa !== "AT_OR_ABOVE") {
    blockers.push("CGPA");
  }
  return { track, eligible: blockers.length === 0, blockers };
}

/** Keeps only known option ids, without repeats, up to the question's pick limit. */
function validPicks(question: FitBranchQuestion, picks: readonly string[] | undefined): FitOption[] {
  const chosen: FitOption[] = [];
  for (const id of picks ?? []) {
    const option = question.options.find((o) => o.id === id);
    if (option && !chosen.includes(option) && chosen.length < question.maxPicks) chosen.push(option);
  }
  return chosen;
}

/** The most points a branch can get from one question, picking its best options up to the limit. */
function maxFromQuestion(question: FitBranchQuestion, branch: Branch): number {
  return question.options
    .map((o) => o.points[branch] ?? 0)
    .sort((a, b) => b - a)
    .slice(0, question.maxPicks)
    .reduce((sum, p) => sum + p, 0);
}

export function scoreBranches(
  branchPicks: FitAnswers["branchPicks"],
  questions: readonly FitBranchQuestion[] = FIT_BRANCH_QUESTIONS,
): BranchFit[] {
  const tieWeight: Record<Branch, number> = { ARMY: 0, NAVY: 0, AIR_FORCE: 0 };
  const fits = FIT_BRANCHES.map((branch) => {
    let points = 0;
    let maxPoints = 0;
    for (const question of questions) {
      const picks = validPicks(question, branchPicks[question.id]);
      const gained = picks.reduce((sum, o) => sum + (o.points[branch] ?? 0), 0);
      points += gained;
      maxPoints += maxFromQuestion(question, branch);
      if (question.tieBreaker) tieWeight[branch] += gained;
    }
    const percent = maxPoints === 0 ? 0 : Math.round((points / maxPoints) * 100);
    return { branch, points, maxPoints, percent };
  });
  // Rank by percent, then the tie-break question, then the fixed branch order (stable sort).
  return fits.sort((a, b) => b.percent - a.percent || tieWeight[b.branch] - tieWeight[a.branch]);
}

export function findYourFit(answers: FitAnswers): FitResult {
  const tracks = FIT_TRACKS.map((track) => trackFit(track, answers));
  const preferred = tracks.find((t) => t.track === answers.preferredTrack);
  const preferredTrackEligible = preferred?.eligible ?? false;
  const suggestedTrack = preferredTrackEligible
    ? answers.preferredTrack
    : (tracks.find((t) => t.eligible)?.track ?? null);
  return {
    branches: scoreBranches(answers.branchPicks),
    tracks,
    suggestedTrack,
    preferredTrackEligible,
  };
}
