import { describe, expect, it } from "vitest";
import {
  canCancelIntake,
  canCompleteIntake,
  canDeleteIntake,
  checkIntakeEdit,
  dateRangesOverlap,
  intakeFieldLocks,
  intakeVisibility,
  isIntakeOpen,
  type IntakeEditState,
} from "@/lib/intake-rules";

describe("intakeVisibility", () => {
  it("treats both boundary minutes as open", () => {
    const opens = "2027-01-05T09:00";
    const closes = "2027-03-31T17:00";
    expect(intakeVisibility(opens, closes, "2027-01-05T09:00")).toBe("OPEN");
    expect(intakeVisibility(opens, closes, "2027-03-31T17:00")).toBe("OPEN");
    expect(intakeVisibility(opens, closes, "2027-01-05T08:59")).toBe("UPCOMING");
    expect(intakeVisibility(opens, closes, "2027-03-31T17:01")).toBe("CLOSED");
  });
  it("is open only when published", () => {
    const times = { opensAt: "2027-01-05T00:00", closesAt: "2027-03-31T23:59" };
    const now = "2027-02-01T10:00";
    expect(isIntakeOpen({ status: "DRAFT", ...times }, now)).toBe(false);
    expect(isIntakeOpen({ status: "PUBLISHED", ...times }, now)).toBe(true);
    expect(isIntakeOpen({ status: "COMPLETED", ...times }, now)).toBe(false);
  });
});

describe("dateRangesOverlap", () => {
  it("includes touching ranges", () => {
    const a = { opensAt: "2027-01-01T00:00", closesAt: "2027-01-31T12:00" };
    expect(dateRangesOverlap(a, { opensAt: "2027-01-31T12:00", closesAt: "2027-02-28T23:59" })).toBe(true);
    expect(dateRangesOverlap(a, { opensAt: "2027-01-31T12:01", closesAt: "2027-02-28T23:59" })).toBe(false);
  });
});

describe("checkIntakeEdit", () => {
  const state: IntakeEditState = {
    status: "PUBLISHED",
    applicationCount: 0,
    verificationFinalized: false,
    opensAt: "2027-01-05T00:00",
    closesAt: "2027-03-31T23:59",
  };
  const dates = { opensAt: "2027-01-05T00:00", closesAt: "2027-03-31T23:59" };

  it("allows everything before any application exists", () => {
    expect(checkIntakeEdit(state, ["track", "weights", "opensAt"], dates)).toBeNull();
  });
  it("rejects edits to completed intakes and inverted or equal times", () => {
    expect(checkIntakeEdit({ ...state, status: "COMPLETED" }, ["title"], dates)).toBe("COMPLETED");
    expect(checkIntakeEdit(state, ["closesAt"], { opensAt: "2027-02-01T00:00", closesAt: "2027-01-01T00:00" })).toBe(
      "CLOSE_BEFORE_OPEN",
    );
    expect(checkIntakeEdit(state, ["closesAt"], { opensAt: "2027-02-01T09:00", closesAt: "2027-02-01T09:00" })).toBe(
      "CLOSE_BEFORE_OPEN",
    );
  });
  it("freezes track and criteria once applications exist", () => {
    const withApplications = { ...state, applicationCount: 3 };
    expect(checkIntakeEdit(withApplications, ["track"], dates)).toBe("CRITERIA_LOCKED");
    expect(checkIntakeEdit(withApplications, ["benchmarks"], dates)).toBe("CRITERIA_LOCKED");
    expect(checkIntakeEdit(withApplications, ["title", "quota", "location"], dates)).toBeNull();
    expect(checkIntakeEdit(withApplications, ["opensAt"], dates)).toBe("OPEN_DATE_LOCKED");
  });
  it("lets the close time move, but not later once Verification is finalized", () => {
    const withApplications = { ...state, applicationCount: 3 };
    const later = { opensAt: "2027-01-05T00:00", closesAt: "2027-04-30T23:59" };
    const earlier = { opensAt: "2027-01-05T00:00", closesAt: "2027-03-01T23:59" };
    expect(checkIntakeEdit(withApplications, ["closesAt"], later)).toBeNull();
    const finalized = { ...withApplications, verificationFinalized: true };
    expect(checkIntakeEdit(finalized, ["closesAt"], later)).toBe("CLOSE_EXTENSION_LOCKED");
    expect(checkIntakeEdit(finalized, ["closesAt"], earlier)).toBeNull();
    // Even a few hours later counts as an extension.
    const stateAt17 = { ...finalized, closesAt: "2027-03-31T17:00" };
    const hoursLater = { opensAt: "2027-01-05T00:00", closesAt: "2027-03-31T23:59" };
    expect(checkIntakeEdit(stateAt17, ["closesAt"], hoursLater)).toBe("CLOSE_EXTENSION_LOCKED");
  });
});

describe("lifecycle guards", () => {
  it("deletes only empty drafts", () => {
    expect(canDeleteIntake({ status: "DRAFT", applicationCount: 0 })).toBe(true);
    expect(canDeleteIntake({ status: "DRAFT", applicationCount: 1 })).toBe(false);
    expect(canDeleteIntake({ status: "PUBLISHED", applicationCount: 0 })).toBe(false);
  });
  it("completes only after the interview stage is finalized", () => {
    expect(canCompleteIntake({ status: "PUBLISHED", interviewFinalized: false })).toBe(false);
    expect(canCompleteIntake({ status: "PUBLISHED", interviewFinalized: true })).toBe(true);
    expect(canCompleteIntake({ status: "DRAFT", interviewFinalized: true })).toBe(false);
  });
  it("cancels only a published intake that has not run final selection", () => {
    expect(canCancelIntake({ status: "PUBLISHED", interviewFinalized: false })).toBe(true);
    expect(canCancelIntake({ status: "PUBLISHED", interviewFinalized: true })).toBe(false);
    expect(canCancelIntake({ status: "DRAFT", interviewFinalized: false })).toBe(false);
    expect(canCancelIntake({ status: "COMPLETED", interviewFinalized: false })).toBe(false);
    expect(canCancelIntake({ status: "CANCELLED", interviewFinalized: false })).toBe(false);
  });
  it("freezes a cancelled intake completely", () => {
    const state = { status: "CANCELLED", applicationCount: 0, verificationFinalized: false } as const;
    expect(intakeFieldLocks(state)).toMatchObject({ all: true, criteria: "CANCELLED" });
    expect(
      checkIntakeEdit({ ...state, opensAt: "2026-12-01T00:00", closesAt: "2026-12-10T00:00" }, ["title"], {
        opensAt: "2026-12-01T00:00",
        closesAt: "2026-12-10T00:00",
      }),
    ).toBe("CANCELLED");
  });
});

describe("intakeFieldLocks", () => {
  const base = { status: "PUBLISHED", applicationCount: 0, verificationFinalized: false } as const;

  it("locks nothing before any application exists", () => {
    expect(intakeFieldLocks(base)).toEqual({
      criteria: null,
      opensAt: null,
      all: false,
      closeCanOnlyShorten: false,
    });
  });
  it("locks criteria and the open time once applications exist", () => {
    expect(intakeFieldLocks({ ...base, applicationCount: 2 })).toEqual({
      criteria: "APPLICATIONS",
      opensAt: "APPLICATIONS",
      all: false,
      closeCanOnlyShorten: false,
    });
  });
  it("lets the close time only shorten after Verification is finalized", () => {
    const locks = intakeFieldLocks({ ...base, applicationCount: 2, verificationFinalized: true });
    expect(locks.closeCanOnlyShorten).toBe(true);
  });
  it("locks everything on a completed intake", () => {
    const locks = intakeFieldLocks({ status: "COMPLETED", applicationCount: 2, verificationFinalized: true });
    expect(locks).toEqual({ criteria: "COMPLETED", opensAt: "COMPLETED", all: true, closeCanOnlyShorten: false });
  });
  it("does not lock criteria on a draft with no applications", () => {
    expect(intakeFieldLocks({ ...base, status: "DRAFT" }).criteria).toBeNull();
  });
});
