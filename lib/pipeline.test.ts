import { describe, expect, it } from "vitest";
import type { Stage } from "@/generated/prisma/enums";
import {
  STAGE_ORDER,
  applicantStageStatus,
  checkFinalizeGate,
  checkResultTransition,
  countStageOutcomes,
  currentIntakeStage,
  stageProgressState,
  nextStage,
  planFinalize,
  previousStage,
  type FinalizeGateInput,
  type StageApplicantFacts,
} from "@/lib/pipeline";

const applicant = (id: string, overrides: Partial<StageApplicantFacts> = {}): StageApplicantFacts => ({
  id,
  status: "IN_PROGRESS",
  currentStage: "VERIFICATION",
  outcome: "PASSED",
  ...overrides,
});

const gateInput = (overrides: Partial<FinalizeGateInput> = {}): FinalizeGateInput => ({
  stage: "VERIFICATION",
  stageFinalized: false,
  previousStageFinalized: null,
  closesAt: "2027-03-31T17:00",
  now: "2027-03-31T17:01",
  applicants: [applicant("a"), applicant("b", { outcome: "FAILED" })],
  ...overrides,
});

describe("stage order", () => {
  it("walks the five stages in order", () => {
    expect(previousStage("VERIFICATION")).toBeNull();
    expect(previousStage("APTITUDE")).toBe("VERIFICATION");
    expect(nextStage("PHYSICAL")).toBe("INTERVIEW");
    expect(nextStage("INTERVIEW")).toBeNull();
  });
});

describe("countStageOutcomes", () => {
  it("counts only in-progress applicants at an open stage", () => {
    const people = [
      applicant("a", { outcome: "PENDING" }),
      applicant("b", { outcome: "FLAGGED" }),
      applicant("c"),
      applicant("d", { status: "WITHDRAWN" }),
      applicant("e", { currentStage: "APTITUDE" }),
    ];
    expect(countStageOutcomes(people, "VERIFICATION", false)).toEqual({ PENDING: 1, PASSED: 1, FAILED: 0, FLAGGED: 1 });
  });

  it("keeps the final numbers of a finalized stage after applicants move on or are rejected", () => {
    const people = [
      applicant("moved on", { currentStage: "MEDICAL" }),
      applicant("selected", { currentStage: "INTERVIEW", status: "SELECTED" }),
      applicant("failed here", { currentStage: "APTITUDE", status: "REJECTED", outcome: "FAILED" }),
      applicant("rejected earlier, no result here", { status: "REJECTED", outcome: "PENDING" }),
      applicant("withdrawn", { currentStage: "APTITUDE", status: "WITHDRAWN" }),
    ];
    expect(countStageOutcomes(people, "APTITUDE", true)).toEqual({ PENDING: 0, PASSED: 2, FAILED: 1, FLAGGED: 0 });
  });
});

describe("checkFinalizeGate", () => {
  it("passes when everyone has a decided result and the intake has closed", () => {
    expect(checkFinalizeGate(gateInput())).toEqual([]);
  });

  it("blocks Verification until the close time has passed", () => {
    expect(checkFinalizeGate(gateInput({ now: "2027-03-31T17:00" }))).toEqual([{ code: "INTAKE_STILL_OPEN" }]);
  });

  it("does not apply the close-date rule to later stages", () => {
    const input = gateInput({
      stage: "APTITUDE",
      previousStageFinalized: true,
      now: "2027-03-01T09:00",
      applicants: [applicant("a", { currentStage: "APTITUDE" })],
    });
    expect(checkFinalizeGate(input)).toEqual([]);
  });

  it("blocks when the previous stage is not finalized, or this one already is", () => {
    const later = gateInput({ stage: "APTITUDE", previousStageFinalized: false, applicants: [] });
    expect(checkFinalizeGate(later)).toEqual([{ code: "PREVIOUS_STAGE_NOT_FINALIZED" }]);
    expect(checkFinalizeGate(gateInput({ stageFinalized: true }))).toEqual([{ code: "ALREADY_FINALIZED" }]);
  });

  it("counts pending and flagged results", () => {
    const applicants = [
      applicant("a", { outcome: "PENDING" }),
      applicant("b", { outcome: "PENDING" }),
      applicant("c", { outcome: "FLAGGED" }),
      applicant("d"),
    ];
    expect(checkFinalizeGate(gateInput({ applicants }))).toEqual([
      { code: "PENDING_RESULTS", count: 2 },
      { code: "FLAGGED_RESULTS", count: 1 },
    ]);
  });

  it("ignores rejected, withdrawn and applicants at other stages", () => {
    const applicants = [
      applicant("a"),
      applicant("rejected", { status: "REJECTED", outcome: "PENDING" }),
      applicant("withdrawn", { status: "WITHDRAWN", outcome: "PENDING" }),
      applicant("elsewhere", { currentStage: "APTITUDE", outcome: "PENDING" }),
    ];
    expect(checkFinalizeGate(gateInput({ applicants }))).toEqual([]);
  });

  it("reports every blocker at once", () => {
    const blockers = checkFinalizeGate(
      gateInput({ stageFinalized: true, now: "2027-03-01T09:00", applicants: [applicant("a", { outcome: "PENDING" })] }),
    );
    expect(blockers.map((blocker) => blocker.code)).toEqual(["ALREADY_FINALIZED", "INTAKE_STILL_OPEN", "PENDING_RESULTS"]);
  });
});

describe("planFinalize", () => {
  it("advances passers and rejects failers, leaving everyone else alone", () => {
    const applicants = [
      applicant("pass"),
      applicant("fail", { outcome: "FAILED" }),
      applicant("gone", { status: "WITHDRAWN", outcome: "PASSED" }),
      applicant("elsewhere", { currentStage: "MEDICAL" }),
    ];
    expect(planFinalize(applicants, "VERIFICATION")).toEqual({ advance: ["pass"], reject: ["fail"] });
  });
});

describe("checkResultTransition", () => {
  it("allows plain decisions without a remark", () => {
    expect(checkResultTransition("PENDING", "PASSED", null)).toBeNull();
    expect(checkResultTransition("PASSED", "FAILED", null)).toBeNull();
  });
  it("requires a remark to flag and to resolve a flag", () => {
    expect(checkResultTransition("PENDING", "FLAGGED", null)).toBe("REMARK_REQUIRED");
    expect(checkResultTransition("PENDING", "FLAGGED", "   ")).toBe("REMARK_REQUIRED");
    expect(checkResultTransition("PENDING", "FLAGGED", "Blurry certificate")).toBeNull();
    expect(checkResultTransition("FLAGGED", "PASSED", null)).toBe("REMARK_REQUIRED");
    expect(checkResultTransition("FLAGGED", "FAILED", "Certificate is forged")).toBeNull();
  });
  it("treats repeating the same outcome as no change", () => {
    expect(checkResultTransition("PASSED", "PASSED", null)).toBe("NO_CHANGE");
  });
  it("counts a corrected measurement as a change even if the outcome is the same", () => {
    expect(checkResultTransition("PASSED", "PASSED", null, { measurementsChanged: true })).toBeNull();
  });
});

describe("applicantStageStatus", () => {
  it("hides outcomes until the stage is finalized", () => {
    expect(applicantStageStatus({ stageFinalized: false, outcome: "PASSED" })).toBe("IN_REVIEW");
    expect(applicantStageStatus({ stageFinalized: false, outcome: "FAILED" })).toBe("IN_REVIEW");
    expect(applicantStageStatus({ stageFinalized: true, outcome: "PASSED" })).toBe("PASSED");
    expect(applicantStageStatus({ stageFinalized: true, outcome: "FAILED" })).toBe("FAILED");
  });
  it("shows later stages as upcoming and flags as in review", () => {
    expect(applicantStageStatus({ stageFinalized: false, outcome: null })).toBe("UPCOMING");
    expect(applicantStageStatus({ stageFinalized: true, outcome: "FLAGGED" })).toBe("IN_REVIEW");
  });
});

describe("currentIntakeStage", () => {
  const rows = (finalized: Stage[]) =>
    STAGE_ORDER.map((stage) => ({ stage, finalizedAt: finalized.includes(stage) ? new Date("2027-01-01") : null }));

  it("is Verification until it is finalized", () => {
    expect(currentIntakeStage(rows([]))).toBe("VERIFICATION");
  });
  it("is the first stage that is not finalized", () => {
    expect(currentIntakeStage(rows(["VERIFICATION"]))).toBe("APTITUDE");
    expect(currentIntakeStage(rows(["VERIFICATION", "APTITUDE", "MEDICAL"]))).toBe("PHYSICAL");
  });
  it("is FINISHED once all five are finalized", () => {
    expect(currentIntakeStage(rows([...STAGE_ORDER]))).toBe("FINISHED");
  });
});

describe("stageProgressState", () => {
  const rows = (finalized: Stage[]) =>
    STAGE_ORDER.map((stage) => ({ stage, finalizedAt: finalized.includes(stage) ? new Date("2027-01-01") : null }));

  it("marks finalized stages done, the first open one current, the rest upcoming", () => {
    const stages = rows(["VERIFICATION", "APTITUDE"]);
    expect(STAGE_ORDER.map((stage) => stageProgressState(stage, stages, "PUBLISHED"))).toEqual([
      "DONE",
      "DONE",
      "CURRENT",
      "UPCOMING",
      "UPCOMING",
    ]);
  });
  it("has no current stage on a draft", () => {
    expect(stageProgressState("VERIFICATION", rows([]), "DRAFT")).toBe("UPCOMING");
  });
  it("has no current stage once everything is finalized", () => {
    const stages = rows([...STAGE_ORDER]);
    expect(STAGE_ORDER.map((stage) => stageProgressState(stage, stages, "PUBLISHED"))).toEqual(Array(5).fill("DONE"));
  });
});
