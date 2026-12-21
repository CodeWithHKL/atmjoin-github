import { describe, expect, it } from "vitest";
import { findYourFit, parseAge, parseCgpa, scoreBranches, trackFit, type FitAnswers, type OpenIntake } from "./fit";

const facts = { age: 22, education: "DEGREE", cgpa: 3.2 } as const;

const answers = (overrides: Partial<FitAnswers> = {}): FitAnswers => ({
  ...facts,
  preferredTrack: "OFFICER",
  branchPicks: {},
  ...overrides,
});

describe("trackFit", () => {
  it("accepts a young graduate with a good CGPA for every track", () => {
    for (const track of ["OFFICER", "ENLISTMENT", "SPECIALIST"] as const) {
      expect(trackFit(track, facts)).toEqual({ track, eligible: true, blockers: [] });
    }
  });

  it("blocks everyone under 18", () => {
    expect(trackFit("ENLISTMENT", { ...facts, age: 17 }).blockers).toEqual(["TOO_YOUNG"]);
  });

  it("applies each track's own maximum age", () => {
    const at = (age: number) =>
      (["OFFICER", "ENLISTMENT", "SPECIALIST"] as const).map((t) => trackFit(t, { ...facts, age }).eligible);
    expect(at(25)).toEqual([true, true, true]);
    expect(at(26)).toEqual([true, false, true]);
    expect(at(30)).toEqual([true, false, true]);
    expect(at(31)).toEqual([false, false, true]);
    expect(at(35)).toEqual([false, false, true]);
    expect(at(36)).toEqual([false, false, false]);
  });

  it("needs a degree for officer and specialist, but SPM is enough for enlistment", () => {
    const spm = { ...facts, education: "SPM", cgpa: null } as const;
    expect(trackFit("OFFICER", spm).blockers).toEqual(["EDUCATION"]);
    expect(trackFit("SPECIALIST", spm).blockers).toEqual(["EDUCATION"]);
    expect(trackFit("ENLISTMENT", spm).eligible).toBe(true);
    expect(trackFit("ENLISTMENT", { ...spm, education: "DIPLOMA" }).eligible).toBe(true);
  });

  it("needs the minimum CGPA for degree tracks only", () => {
    const low = { ...facts, cgpa: 2.49 } as const;
    expect(trackFit("OFFICER", low).blockers).toEqual(["CGPA"]);
    expect(trackFit("ENLISTMENT", low).eligible).toBe(true);
  });

  it("lists every reason at once", () => {
    expect(trackFit("OFFICER", { age: 40, education: "SPM", cgpa: null }).blockers).toEqual([
      "TOO_OLD",
      "EDUCATION",
    ]);
  });
});

describe("scoreBranches", () => {
  it("gives every branch the same maximum, so percentages compare fairly", () => {
    const maxima = scoreBranches({}).map((b) => b.maxPoints);
    expect(new Set(maxima).size).toBe(1);
  });

  it("puts a clear sea preference first with a full match", () => {
    const [top] = scoreBranches({
      workplace: ["sea"],
      interests: ["ships", "engineering"],
      timeAway: ["weeksAtSea"],
      team: ["tightCrew"],
    });
    expect(top).toMatchObject({ branch: "NAVY", percent: 100 });
  });

  it("ignores unknown ids, repeats and picks past the limit", () => {
    const fits = scoreBranches({
      interests: ["outdoor", "outdoor", "made-up", "logistics", "ships"],
      workplace: ["land", "sea"],
    });
    const army = fits.find((b) => b.branch === "ARMY");
    const navy = fits.find((b) => b.branch === "NAVY");
    // outdoor 2 + logistics 1 + land 2; "ships" and "sea" are past each question's limit
    expect(army?.points).toBe(5);
    expect(navy?.points).toBe(1);
  });

  it("breaks a tie with the workplace answer", () => {
    // Air Force gets 2 from workplace, Army 2 from team: a tie that workplace settles
    const tied = scoreBranches({ workplace: ["air"], team: ["largeGround"] });
    expect(tied[0].points).toBe(tied[1].points);
    expect(tied.map((b) => b.branch)).toEqual(["AIR_FORCE", "ARMY", "NAVY"]);
    // More points still beat the tie-breaker
    const ahead = scoreBranches({ workplace: ["air"], team: ["largeGround"], timeAway: ["fieldCamp"] });
    expect(ahead[0].branch).toBe("ARMY");
  });

  it("falls back to the fixed branch order when nothing separates them", () => {
    expect(scoreBranches({}).map((b) => b.branch)).toEqual(["ARMY", "NAVY", "AIR_FORCE"]);
    expect(scoreBranches({ workplace: ["unsure"] }).map((b) => b.branch)).toEqual(["ARMY", "NAVY", "AIR_FORCE"]);
  });
});

describe("findYourFit", () => {
  it("suggests the preferred track when it is open to the person", () => {
    const result = findYourFit(answers({ preferredTrack: "SPECIALIST" }), []);
    expect(result.suggestedTrack).toBe("SPECIALIST");
  });

  it("falls back to the first eligible track when the preferred one is closed", () => {
    const result = findYourFit(answers({ education: "SPM", cgpa: null, preferredTrack: "OFFICER" }), []);
    expect(result.suggestedTrack).toBe("ENLISTMENT");
  });

  it("suggests no track when none fits", () => {
    const result = findYourFit(answers({ age: 28, education: "SPM", cgpa: null }), []);
    expect(result.suggestedTrack).toBeNull();
    expect(result.tracks.every((t) => !t.eligible)).toBe(true);
  });
});

describe("findYourFit against the open intakes", () => {
  const intake = (overrides: Partial<OpenIntake> = {}): OpenIntake => ({
    code: "INT-ARMY-2026-0001",
    title: "Army specialists",
    branch: "ARMY",
    track: "SPECIALIST",
    ageMin: 18,
    ageMax: 45,
    minEducation: "DEGREE",
    minCgpa: 2.5,
    closesAt: "2026-12-31T23:59",
    ...overrides,
  });
  const at40 = answers({ age: 40 });
  const codes = (fit: ReturnType<typeof findYourFit>) => fit.openMatches.map((match) => match.code);

  it("suggests a track past its usual age limit when an open intake of the best branch accepts that age", () => {
    expect(findYourFit(at40, []).suggestedTrack).toBeNull();
    const result = findYourFit(at40, [intake()]);
    expect(result.suggestedTrack).toBe("SPECIALIST");
    expect(result.tracks.find((t) => t.track === "SPECIALIST")).toMatchObject({ eligible: false, openMatches: 1 });
  });

  it("checks the exact age, inclusive at both ends", () => {
    const matches = (age: number) => findYourFit(answers({ age }), [intake({ ageMin: 21 })]).openMatches.length;
    expect([20, 21, 45, 46].map(matches)).toEqual([0, 1, 1, 0]);
  });

  it("lists a match in another branch without naming its track for the best branch", () => {
    const result = findYourFit(at40, [intake({ branch: "NAVY" })]);
    expect(result.branches[0].branch).toBe("ARMY");
    expect(result.suggestedTrack).toBeNull();
    expect(result.openMatches).toHaveLength(1);
  });

  it("leaves out an intake stricter than the usual limits, and counts it as a miss", () => {
    const strict = intake({ minCgpa: 3.5, ageMax: 35 });
    const result = findYourFit(answers({ preferredTrack: "SPECIALIST" }), [strict]);
    expect(result).toMatchObject({ suggestedTrack: "SPECIALIST", openMatches: [], openMisses: 1 });
  });

  it("does not ask an enlistment intake for a CGPA", () => {
    const enlistment = intake({ track: "ENLISTMENT", minEducation: "SPM", minCgpa: null, ageMax: 25 });
    expect(findYourFit(answers({ education: "SPM", cgpa: null }), [enlistment]).openMatches).toHaveLength(1);
  });

  it("orders matches by branch, then the suggested track, then the closing date", () => {
    const result = findYourFit(answers({ preferredTrack: "SPECIALIST" }), [
      intake({ code: "NAVY", branch: "NAVY", closesAt: "2026-01-01T00:00" }),
      intake({ code: "OFFICER", track: "OFFICER", closesAt: "2026-01-01T00:00" }),
      intake({ code: "LATE" }),
      intake({ code: "SOON", closesAt: "2026-12-01T23:59" }),
    ]);
    expect(codes(result)).toEqual(["SOON", "LATE", "OFFICER", "NAVY"]);
  });
});

describe("typed answers", () => {
  it("reads a whole age from 1 to 99", () => {
    expect(["21", " 40 ", "0", "05", "21.5", "-3", "100", "abc", ""].map(parseAge)).toEqual([21, 40, null, null, null, null, null, null, null]);
  });

  it("reads a CGPA from 0.00 to 4.00", () => {
    expect(["3.2", "2,75", "4.00", "0", "4.01", "3.255", "x", ""].map(parseCgpa)).toEqual([3.2, 2.75, 4, 0, null, null, null, null]);
  });
});
