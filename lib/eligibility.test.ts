import { describe, expect, it } from "vitest";
import { ageOn, checkEligibility, type ApplicantFacts, type EligibilityCriteria } from "@/lib/eligibility";

const officer: EligibilityCriteria = {
  track: "OFFICER",
  ageMin: 18,
  ageMax: 30,
  minEducation: "DEGREE",
  minCgpa: 2.5,
};
const enlistment: EligibilityCriteria = {
  track: "ENLISTMENT",
  ageMin: 18,
  ageMax: 25,
  minEducation: "SPM",
  minCgpa: null,
};
const graduate: ApplicantFacts = {
  dateOfBirth: "2003-06-15",
  citizenMalaysian: true,
  education: "DEGREE",
  cgpa: 3.2,
};

describe("ageOn", () => {
  it("counts a birthday on the day itself", () => {
    expect(ageOn("2000-06-15", "2026-06-14")).toBe(25);
    expect(ageOn("2000-06-15", "2026-06-15")).toBe(26);
  });
});

describe("checkEligibility", () => {
  it("accepts a qualified graduate for officer", () => {
    expect(checkEligibility(graduate, officer, "2027-01-10")).toEqual({ eligible: true, failures: [] });
  });

  it("enforces the age range at both ends", () => {
    const tooOld = checkEligibility({ ...graduate, dateOfBirth: "1990-01-01" }, officer, "2027-01-10");
    expect(tooOld.failures).toEqual(["TOO_OLD"]);
    const tooYoung = checkEligibility({ ...graduate, dateOfBirth: "2010-01-01" }, officer, "2027-01-10");
    expect(tooYoung.failures).toEqual(["TOO_YOUNG"]);
  });

  it("requires a minimum CGPA for officer and specialist but not enlistment", () => {
    const low = { ...graduate, cgpa: 2.4 };
    expect(checkEligibility(low, officer, "2027-01-10").failures).toEqual(["CGPA"]);
    expect(checkEligibility(low, { ...officer, track: "SPECIALIST" }, "2027-01-10").failures).toEqual(["CGPA"]);
    expect(checkEligibility(low, enlistment, "2027-01-10").eligible).toBe(true);
  });

  it("fails officer when CGPA is missing", () => {
    expect(checkEligibility({ ...graduate, cgpa: null }, officer, "2027-01-10").failures).toEqual(["CGPA"]);
  });

  it("fails education and citizenship", () => {
    const spmHolder: ApplicantFacts = { ...graduate, education: "SPM", cgpa: null, citizenMalaysian: false };
    expect(checkEligibility(spmHolder, officer, "2027-01-10").failures).toEqual(["NOT_CITIZEN", "EDUCATION", "CGPA"]);
  });

  it("lets a higher qualification apply to enlistment", () => {
    expect(checkEligibility(graduate, enlistment, "2027-01-10").eligible).toBe(true);
  });
});
