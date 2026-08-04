import { describe, expect, it } from "vitest";
import {
  canCompleteIntake,
  canDeleteIntake,
  checkIntakeEdit,
  dateRangesOverlap,
  intakeVisibility,
  isIntakeOpen,
  type IntakeEditState,
} from "@/lib/intake-rules";

describe("intakeVisibility", () => {
  it("treats both boundary days as open", () => {
    expect(intakeVisibility("2027-01-05", "2027-03-31", "2027-01-05")).toBe("OPEN");
    expect(intakeVisibility("2027-01-05", "2027-03-31", "2027-03-31")).toBe("OPEN");
    expect(intakeVisibility("2027-01-05", "2027-03-31", "2027-01-04")).toBe("UPCOMING");
    expect(intakeVisibility("2027-01-05", "2027-03-31", "2027-04-01")).toBe("CLOSED");
  });
  it("is open only when published", () => {
    const dates = { opensOn: "2027-01-05", closesOn: "2027-03-31" };
    expect(isIntakeOpen({ status: "DRAFT", ...dates }, "2027-02-01")).toBe(false);
    expect(isIntakeOpen({ status: "PUBLISHED", ...dates }, "2027-02-01")).toBe(true);
    expect(isIntakeOpen({ status: "COMPLETED", ...dates }, "2027-02-01")).toBe(false);
  });
});

describe("dateRangesOverlap", () => {
  it("includes touching ranges", () => {
    const a = { opensOn: "2027-01-01", closesOn: "2027-01-31" };
    expect(dateRangesOverlap(a, { opensOn: "2027-01-31", closesOn: "2027-02-28" })).toBe(true);
    expect(dateRangesOverlap(a, { opensOn: "2027-02-01", closesOn: "2027-02-28" })).toBe(false);
  });
});

describe("checkIntakeEdit", () => {
  const state: IntakeEditState = {
    status: "PUBLISHED",
    applicationCount: 0,
    verificationFinalized: false,
    opensOn: "2027-01-05",
    closesOn: "2027-03-31",
  };
  const dates = { opensOn: "2027-01-05", closesOn: "2027-03-31" };

  it("allows everything before any application exists", () => {
    expect(checkIntakeEdit(state, ["track", "weights", "opensOn"], dates)).toBeNull();
  });
  it("rejects edits to completed intakes and inverted dates", () => {
    expect(checkIntakeEdit({ ...state, status: "COMPLETED" }, ["title"], dates)).toBe("COMPLETED");
    expect(checkIntakeEdit(state, ["closesOn"], { opensOn: "2027-02-01", closesOn: "2027-01-01" })).toBe(
      "CLOSE_BEFORE_OPEN",
    );
  });
  it("freezes track and criteria once applications exist", () => {
    const withApplications = { ...state, applicationCount: 3 };
    expect(checkIntakeEdit(withApplications, ["track"], dates)).toBe("CRITERIA_LOCKED");
    expect(checkIntakeEdit(withApplications, ["benchmarks"], dates)).toBe("CRITERIA_LOCKED");
    expect(checkIntakeEdit(withApplications, ["title", "quota", "location"], dates)).toBeNull();
    expect(checkIntakeEdit(withApplications, ["opensOn"], dates)).toBe("OPEN_DATE_LOCKED");
  });
  it("lets the close date move, but not later once Verification is finalized", () => {
    const withApplications = { ...state, applicationCount: 3 };
    const later = { opensOn: "2027-01-05", closesOn: "2027-04-30" };
    const earlier = { opensOn: "2027-01-05", closesOn: "2027-03-01" };
    expect(checkIntakeEdit(withApplications, ["closesOn"], later)).toBeNull();
    const finalized = { ...withApplications, verificationFinalized: true };
    expect(checkIntakeEdit(finalized, ["closesOn"], later)).toBe("CLOSE_EXTENSION_LOCKED");
    expect(checkIntakeEdit(finalized, ["closesOn"], earlier)).toBeNull();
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
});
