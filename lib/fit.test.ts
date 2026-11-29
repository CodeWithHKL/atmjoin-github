import { describe, expect, it } from "vitest";
import { findYourFit, scoreBranches, trackFit, type FitAnswers } from "./fit";

const facts = { ageGroup: "18_25", education: "DEGREE", cgpa: "AT_OR_ABOVE" } as const;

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
    expect(trackFit("ENLISTMENT", { ...facts, ageGroup: "UNDER_18" }).blockers).toEqual(["TOO_YOUNG"]);
  });

  it("applies each track's own maximum age", () => {
    const at = (ageGroup: FitAnswers["ageGroup"]) =>
      (["OFFICER", "ENLISTMENT", "SPECIALIST"] as const).map((t) => trackFit(t, { ...facts, ageGroup }).eligible);
    expect(at("26_30")).toEqual([true, false, true]);
    expect(at("31_35")).toEqual([false, false, true]);
    expect(at("OVER_35")).toEqual([false, false, false]);
  });

  it("needs a degree for officer and specialist, but SPM is enough for enlistment", () => {
    const spm = { ...facts, education: "SPM", cgpa: null } as const;
    expect(trackFit("OFFICER", spm).blockers).toEqual(["EDUCATION"]);
    expect(trackFit("SPECIALIST", spm).blockers).toEqual(["EDUCATION"]);
    expect(trackFit("ENLISTMENT", spm).eligible).toBe(true);
    expect(trackFit("ENLISTMENT", { ...spm, education: "DIPLOMA" }).eligible).toBe(true);
  });

  it("needs the minimum CGPA for degree tracks only", () => {
    const low = { ...facts, cgpa: "BELOW" } as const;
    expect(trackFit("OFFICER", low).blockers).toEqual(["CGPA"]);
    expect(trackFit("ENLISTMENT", low).eligible).toBe(true);
  });

  it("lists every reason at once", () => {
    expect(trackFit("OFFICER", { ageGroup: "OVER_35", education: "SPM", cgpa: null }).blockers).toEqual([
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
    const result = findYourFit(answers({ preferredTrack: "SPECIALIST" }));
    expect(result.suggestedTrack).toBe("SPECIALIST");
    expect(result.preferredTrackEligible).toBe(true);
  });

  it("falls back to the first eligible track when the preferred one is closed", () => {
    const result = findYourFit(answers({ education: "SPM", cgpa: null, preferredTrack: "OFFICER" }));
    expect(result.preferredTrackEligible).toBe(false);
    expect(result.suggestedTrack).toBe("ENLISTMENT");
  });

  it("suggests no track when none fits", () => {
    const result = findYourFit(answers({ ageGroup: "26_30", education: "SPM", cgpa: null }));
    expect(result.suggestedTrack).toBeNull();
    expect(result.tracks.every((t) => !t.eligible)).toBe(true);
  });
});
