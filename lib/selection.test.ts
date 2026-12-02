import { describe, expect, it } from "vitest";
import {
  academicFraction,
  computeFinalSelection,
  physicalFraction,
  selectionFingerprint,
  type Candidate,
  type SelectionRules,
} from "@/lib/selection";

const benchmark = { maxRunSeconds: 780, minPushUps: 30, minSitUps: 30 };

const candidate = (id: string, orderNo: number, overrides: Partial<Candidate> = {}): Candidate => ({
  id,
  orderNo,
  cgpa: 3.2,
  aptitudeScore: 70,
  physical: { runSeconds: 780, pushUps: 30, sitUps: 30 },
  interviewScore: 70,
  interviewPassed: true,
  passedEarlierStages: true,
  benchmark,
  ...overrides,
});

const rules = (overrides: Partial<SelectionRules> = {}): SelectionRules => ({
  track: "OFFICER",
  weights: { academic: 30, aptitude: 25, physical: 20, interview: 25 },
  quota: 2,
  waitlistDepth: 1,
  ...overrides,
});

describe("fractions", () => {
  it("scores officer and specialist academics as CGPA / 4 and enlistment as full marks", () => {
    expect(academicFraction("OFFICER", 3)).toBe(0.75);
    expect(academicFraction("SPECIALIST", 4)).toBe(1);
    expect(academicFraction("OFFICER", null)).toBe(0);
    expect(academicFraction("ENLISTMENT", null)).toBe(1);
  });
  it("scores meeting every benchmark exactly as two thirds, and 1.5x or better as full marks", () => {
    expect(physicalFraction({ runSeconds: 780, pushUps: 30, sitUps: 30 }, benchmark)).toBeCloseTo(2 / 3, 10);
    expect(physicalFraction({ runSeconds: 520, pushUps: 45, sitUps: 45 }, benchmark)).toBe(1);
    expect(physicalFraction({ runSeconds: 300, pushUps: 100, sitUps: 100 }, benchmark)).toBe(1);
  });
  it("rewards a faster run and more repetitions", () => {
    const base = physicalFraction({ runSeconds: 780, pushUps: 30, sitUps: 30 }, benchmark);
    expect(physicalFraction({ runSeconds: 700, pushUps: 30, sitUps: 30 }, benchmark)).toBeGreaterThan(base);
    expect(physicalFraction({ runSeconds: 780, pushUps: 36, sitUps: 30 }, benchmark)).toBeGreaterThan(base);
  });
  it("handles a zero minimum without dividing by zero", () => {
    const lenient = { maxRunSeconds: 780, minPushUps: 0, minSitUps: 0 };
    expect(Number.isFinite(physicalFraction({ runSeconds: 700, pushUps: 0, sitUps: 0 }, lenient))).toBe(true);
  });
});

describe("computeFinalSelection", () => {
  it("selects the top quota, waitlists the next few and rejects the rest, by total points", () => {
    const decisions = computeFinalSelection(
      [
        candidate("low", 1, { interviewScore: 50 }),
        candidate("high", 2, { interviewScore: 95 }),
        candidate("mid", 3, { interviewScore: 80 }),
        candidate("midlow", 4, { interviewScore: 65 }),
      ],
      rules(),
    );
    const byId = Object.fromEntries(decisions.map((decision) => [decision.id, decision]));
    expect([byId.high.decision, byId.high.rank]).toEqual(["SELECTED", 1]);
    expect([byId.mid.decision, byId.mid.rank]).toEqual(["SELECTED", 2]);
    expect([byId.midlow.decision, byId.midlow.rank]).toEqual(["WAITLISTED", 3]);
    expect([byId.low.decision, byId.low.rank, byId.low.reason]).toEqual(["REJECTED", null, "NOT_RANKED"]);
  });

  it("computes points as fraction x weight and leaves medical unweighted", () => {
    const [only] = computeFinalSelection([candidate("a", 1)], rules());
    // academic 3.2/4*30 = 24, aptitude 0.7*25 = 17.5, physical 2/3*20 = 13.333333, interview 0.7*25 = 17.5
    expect(only.totalPoints).toBe(72.33);
    expect(only.aptitudePoints).toBe(17.5);
  });

  it("treats totals that show the same 2-decimal score as tied", () => {
    // 72.3333 vs 72.3303 both show 72.33, so the earlier application wins despite the lower raw total.
    const decisions = computeFinalSelection(
      [candidate("late", 2, { cgpa: 3.2 }), candidate("early", 1, { cgpa: 3.1996 })],
      rules({ quota: 1, waitlistDepth: 1 }),
    );
    expect(decisions.find((decision) => decision.id === "early")?.rank).toBe(1);
  });

  it("breaks ties on aptitude points, then application order", () => {
    // Same total (aptitude weight 25, interview weight 25): swap 80/60 scores.
    const decisions = computeFinalSelection(
      [
        candidate("early-low-aptitude", 1, { aptitudeScore: 60, interviewScore: 80 }),
        candidate("late-high-aptitude", 2, { aptitudeScore: 80, interviewScore: 60 }),
        candidate("identical-late", 3, { aptitudeScore: 80, interviewScore: 60 }),
      ],
      rules({ quota: 1, waitlistDepth: 2 }),
    );
    const order = decisions.filter((decision) => decision.rank !== null).sort((a, b) => a.rank! - b.rank!).map((decision) => decision.id);
    expect(order).toEqual(["late-high-aptitude", "identical-late", "early-low-aptitude"]);
  });

  it("rejects interview failures and anyone who did not pass every stage, before ranking", () => {
    const decisions = computeFinalSelection(
      [
        candidate("failed-interview", 1, { interviewPassed: false, interviewScore: 99 }),
        candidate("missed-stage", 2, { passedEarlierStages: false }),
        candidate("ok", 3),
      ],
      rules({ quota: 5 }),
    );
    const byId = Object.fromEntries(decisions.map((decision) => [decision.id, decision]));
    expect(byId["failed-interview"]).toMatchObject({ decision: "REJECTED", reason: "FAILED_INTERVIEW", rank: null });
    expect(byId["missed-stage"]).toMatchObject({ decision: "REJECTED", reason: "INCOMPLETE_RESULTS" });
    expect(byId.ok).toMatchObject({ decision: "SELECTED", rank: 1 });
  });

  it("selects everyone when the quota exceeds the number of passers", () => {
    const decisions = computeFinalSelection([candidate("a", 1), candidate("b", 2)], rules({ quota: 10 }));
    expect(decisions.every((decision) => decision.decision === "SELECTED")).toBe(true);
  });

  it("treats missing scores as incomplete rather than guessing", () => {
    const [decision] = computeFinalSelection([candidate("a", 1, { aptitudeScore: null })], rules());
    expect(decision).toMatchObject({ decision: "REJECTED", reason: "INCOMPLETE_RESULTS" });
  });

  it("handles an empty cohort and a zero waitlist", () => {
    expect(computeFinalSelection([], rules())).toEqual([]);
    const decisions = computeFinalSelection([candidate("a", 1), candidate("b", 2)], rules({ quota: 1, waitlistDepth: 0 }));
    expect(decisions.map((decision) => decision.decision).sort()).toEqual(["REJECTED", "SELECTED"]);
  });

  it("uses the track's academic rule", () => {
    const enlistment = computeFinalSelection([candidate("a", 1, { cgpa: null })], rules({ track: "ENLISTMENT" }));
    const officer = computeFinalSelection([candidate("a", 1, { cgpa: null })], rules({ track: "OFFICER" }));
    expect(enlistment[0].totalPoints - officer[0].totalPoints).toBeCloseTo(30, 5);
  });
});

describe("selectionFingerprint", () => {
  it("is stable under reordering and changes when any decision changes", () => {
    const decisions = computeFinalSelection([candidate("a", 1), candidate("b", 2, { interviewScore: 60 })], rules());
    expect(selectionFingerprint(decisions)).toBe(selectionFingerprint([...decisions].reverse()));
    const changed = computeFinalSelection([candidate("a", 1), candidate("b", 2, { interviewScore: 61 })], rules());
    expect(selectionFingerprint(changed)).not.toBe(selectionFingerprint(decisions));
  });
});
