import { Branch, EducationLevel, Track } from "@/generated/prisma/enums";
import { defaultMaxAge, meetsEducation, trackEducationRule } from "./track-rules";

// Find Your Fit: a public quiz that suggests a branch and a track. Nothing is stored.
// PROPOSED throughout: the questions, points and thresholds are the project's own, not ATM criteria.

/** PROPOSED: the minimum age and CGPA most intakes use (the seed defaults). An intake may set its own. */
export const FIT_MIN_AGE = 18;
export const FIT_MIN_CGPA = 2.5;

/** Parses an age in whole years (1 to 99). Returns null if invalid. */
export function parseAge(typed: string): number | null {
  const value = typed.trim();
  return /^[1-9]\d?$/.test(value) ? Number(value) : null;
}

/** Parses a CGPA (0.00 to 4.00, decimal point or comma). Returns null if invalid. */
export function parseCgpa(typed: string): number | null {
  const value = typed.trim().replace(",", ".");
  return /^\d(\.\d{1,2})?$/.test(value) && Number(value) <= 4 ? Number(value) : null;
}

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

/** Answers that are checked against intake criteria. */
export interface FitFacts {
  age: number;
  education: EducationLevel;
  /** Null unless the education is a degree. */
  cgpa: number | null;
}

export interface FitAnswers extends FitFacts {
  preferredTrack: Track;
  /** Picked option ids per branch question id. */
  branchPicks: Readonly<Record<string, readonly string[]>>;
}

/** Public criteria of an open intake. */
export interface OpenIntake {
  code: string;
  title: string;
  branch: Branch;
  track: Track;
  ageMin: number;
  ageMax: number;
  minEducation: EducationLevel;
  minCgpa: number | null;
  /** Malaysia time, YYYY-MM-DDTHH:mm. */
  closesAt: string;
}

type FitCriteria = Pick<OpenIntake, "track" | "ageMin" | "ageMax" | "minEducation" | "minCgpa">;

export type TrackBlocker = "TOO_YOUNG" | "TOO_OLD" | "EDUCATION" | "CGPA";

export interface TrackFit {
  track: Track;
  /** Meets the usual limits. */
  eligible: boolean;
  blockers: TrackBlocker[];
}

export interface TrackResult extends TrackFit {
  /** Number of matching open intakes of this track, in any branch. */
  openMatches: number;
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
  tracks: TrackResult[];
  /**
   * The preferred track if it is suitable, otherwise the first suitable one, or null. A track is suitable when the
   * usual limits are met or an open intake of the best branch matches.
   */
  suggestedTrack: Track | null;
  /** Open intakes whose criteria fit the answers, best match first. */
  openMatches: OpenIntake[];
  /** Number of open intakes of the suggested branch and track that do not match. */
  openMisses: number;
}

function criteriaBlockers(facts: FitFacts, criteria: FitCriteria): TrackBlocker[] {
  const blockers: TrackBlocker[] = [];
  if (facts.age < criteria.ageMin) blockers.push("TOO_YOUNG");
  if (facts.age > criteria.ageMax) blockers.push("TOO_OLD");
  if (!meetsEducation(facts.education, criteria.minEducation)) {
    blockers.push("EDUCATION");
  } else if (
    trackEducationRule(criteria.track).requiresCgpa &&
    (facts.cgpa === null || facts.cgpa < (criteria.minCgpa ?? 0))
  ) {
    blockers.push("CGPA");
  }
  return blockers;
}

/** Checks the usual limits of a track. findYourFit checks each intake's own criteria. */
export function trackFit(track: Track, facts: FitFacts): TrackFit {
  const blockers = criteriaBlockers(facts, {
    track,
    ageMin: FIT_MIN_AGE,
    ageMax: defaultMaxAge(track),
    // The lowest minimum a track allows is the most generous an intake can be.
    minEducation: trackEducationRule(track).allowedMinimums[0],
    minCgpa: FIT_MIN_CGPA,
  });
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

export function findYourFit(answers: FitAnswers, openIntakes: readonly OpenIntake[]): FitResult {
  const branches = scoreBranches(answers.branchPicks);
  const topBranch = branches[0].branch;
  const matches = openIntakes.filter((intake) => criteriaBlockers(answers, intake).length === 0);
  const tracks = FIT_TRACKS.map((track) => ({
    ...trackFit(track, answers),
    openMatches: matches.filter((intake) => intake.track === track).length,
  }));

  // Outside the usual limits, a track is suggested only if the best branch has a matching intake
  const suggestible = tracks.filter(
    (t) => t.eligible || matches.some((intake) => intake.branch === topBranch && intake.track === t.track),
  );
  const suggestedTrack =
    (suggestible.find((t) => t.track === answers.preferredTrack) ?? suggestible[0])?.track ?? null;

  const branchRank = (intake: OpenIntake) => branches.findIndex((b) => b.branch === intake.branch);
  const trackRank = (intake: OpenIntake) =>
    intake.track === suggestedTrack ? 0 : intake.track === answers.preferredTrack ? 1 : 2;
  const openMatches = matches.sort(
    (a, b) => branchRank(a) - branchRank(b) || trackRank(a) - trackRank(b) || a.closesAt.localeCompare(b.closesAt),
  );
  const openMisses = openIntakes.filter(
    (intake) => intake.branch === topBranch && intake.track === suggestedTrack && !openMatches.includes(intake),
  ).length;

  return { branches, tracks, suggestedTrack, openMatches, openMisses };
}
