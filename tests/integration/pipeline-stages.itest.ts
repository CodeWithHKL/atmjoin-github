import { beforeEach, describe, expect, it } from "vitest";
import { completeIntake, createIntake, publishIntake, updateIntake } from "@/app/actions/intake";
import { enterStageResult, finalizeStage, flagStageResult } from "@/app/actions/stage";
import { malaysiaToday } from "@/lib/clock";
import { prisma } from "@/lib/db";
import { getIntakeStageOverview, getMyProgress, getStageResultDetail, listStageWorklist } from "@/lib/queries/stages";
import { applyConfirmed, createApplicant, createRecruiter, intakeInput, resetDatabase, signInAs } from "./helpers";

beforeEach(async () => {
  await resetDatabase();
});

function yesterday(): string {
  const date = new Date(`${malaysiaToday()}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}

interface Person {
  userId: string;
  applicationId: string;
}

/** An intake that has closed, with its applicants all through Verification. */
async function cohortAtAptitude(genders: ("MALE" | "FEMALE")[]) {
  const recruiter = await createRecruiter("ARMY");
  signInAs(recruiter.id);
  const created = await createIntake(intakeInput());
  if (!created.ok) throw new Error("create failed");
  await publishIntake(created.intakeId);

  const people: Person[] = [];
  for (const [index, gender] of genders.entries()) {
    const user = await createApplicant(`p${index}`, { gender });
    signInAs(user.id);
    const applied = await applyConfirmed(created.intakeId);
    if (!applied.ok) throw new Error(`apply failed: ${applied.error}`);
    people.push({ userId: user.id, applicationId: applied.applicationId });
  }

  signInAs(recruiter.id);
  const closed = await updateIntake(created.intakeId, intakeInput({ closesAt: `${yesterday()}T23:59` }));
  if (!closed.ok) throw new Error("close failed");
  for (const person of people) {
    await enterStageResult({ applicationId: person.applicationId, stage: "VERIFICATION", outcome: "PASSED" });
  }
  expect(await finalizeStage({ intakeId: created.intakeId, stage: "VERIFICATION" })).toMatchObject({ ok: true });
  return { recruiterId: recruiter.id, intakeId: created.intakeId, people };
}

const aptitude = (applicationId: string, score: number, remark?: string) =>
  enterStageResult({ applicationId, stage: "APTITUDE", score, remark });

const medical = (applicationId: string, overrides: Record<string, unknown> = {}) =>
  enterStageResult({
    applicationId,
    stage: "MEDICAL",
    heightCm: 170,
    weightKg: 70,
    fitForService: true,
    ...overrides,
  });

const physical = (applicationId: string, runSeconds: number, pushUps = 40, sitUps = 40) =>
  enterStageResult({ applicationId, stage: "PHYSICAL", runSeconds, pushUps, sitUps });

describe("derived stages", () => {
  it("derives Aptitude pass or fail from the intake's pass score and rejects at finalize", async () => {
    const { intakeId, people } = await cohortAtAptitude(["MALE", "MALE", "MALE"]);
    await aptitude(people[0].applicationId, 50);
    await aptitude(people[1].applicationId, 49);
    await aptitude(people[2].applicationId, 90);
    const results = await prisma.stageResult.findMany({ where: { stage: "APTITUDE" }, orderBy: { application: { orderNo: "asc" } } });
    expect(results.map((result) => [result.outcome, result.aptitudeScore])).toEqual([
      ["PASSED", 50],
      ["FAILED", 49],
      ["PASSED", 90],
    ]);
    expect(await finalizeStage({ intakeId, stage: "APTITUDE" })).toEqual({ ok: true, advanced: 2, rejected: 1 });
    const rejected = await prisma.application.findUniqueOrThrow({ where: { id: people[1].applicationId } });
    expect(rejected).toMatchObject({ status: "REJECTED", rejectedAtStage: "APTITUDE" });

    // Finalized stages keep their counts, and the current stage counts the applicants who advanced
    const overview = await getIntakeStageOverview(intakeId);
    expect(overview?.map((stage) => stage.counts)).toEqual([
      { PENDING: 0, PASSED: 3, FAILED: 0, FLAGGED: 0 },
      { PENDING: 0, PASSED: 2, FAILED: 1, FLAGGED: 0 },
      { PENDING: 2, PASSED: 0, FAILED: 0, FLAGGED: 0 },
      { PENDING: 0, PASSED: 0, FAILED: 0, FLAGGED: 0 },
      { PENDING: 0, PASSED: 0, FAILED: 0, FLAGGED: 0 },
    ]);
  });

  it("walks Medical and Physical, applying the benchmark for the applicant's gender", async () => {
    const { intakeId, people } = await cohortAtAptitude(["MALE", "FEMALE"]);
    for (const person of people) await aptitude(person.applicationId, 80);
    expect(await finalizeStage({ intakeId, stage: "APTITUDE" })).toMatchObject({ ok: true, advanced: 2 });

    for (const person of people) expect(await medical(person.applicationId)).toEqual({ ok: true });
    expect(await finalizeStage({ intakeId, stage: "MEDICAL" })).toMatchObject({ ok: true, advanced: 2 });

    // 850 s is slower than the male limit (780) but within the female limit (900).
    expect(await physical(people[0].applicationId, 850)).toEqual({ ok: true });
    expect(await physical(people[1].applicationId, 850)).toEqual({ ok: true });
    const outcomes = await prisma.stageResult.findMany({ where: { stage: "PHYSICAL" }, orderBy: { application: { orderNo: "asc" } } });
    expect(outcomes.map((result) => result.outcome)).toEqual(["FAILED", "PASSED"]);

    expect(await finalizeStage({ intakeId, stage: "PHYSICAL" })).toEqual({ ok: true, advanced: 1, rejected: 1 });
    const survivor = await prisma.application.findUniqueOrThrow({ where: { id: people[1].applicationId } });
    expect(survivor.currentStage).toBe("INTERVIEW");

    // Interview takes the panel's decision and score; finalizing it belongs to final selection.
    expect(
      await enterStageResult({ applicationId: people[1].applicationId, stage: "INTERVIEW", score: 82, outcome: "PASSED" }),
    ).toEqual({ ok: true });
    expect(await finalizeStage({ intakeId, stage: "INTERVIEW" })).toEqual({ ok: false, error: "stage_not_supported" });
    expect(await completeIntake(intakeId)).toEqual({ ok: false, error: "wrong_status" });
  });

  it("rejects a failed medical however well the applicant scored elsewhere", async () => {
    const { intakeId, people } = await cohortAtAptitude(["MALE", "MALE"]);
    for (const person of people) await aptitude(person.applicationId, 100);
    await finalizeStage({ intakeId, stage: "APTITUDE" });

    await medical(people[0].applicationId, { fitForService: false, doctorNote: "Heart murmur" });
    await medical(people[1].applicationId, { heightCm: 159 });
    expect(await finalizeStage({ intakeId, stage: "MEDICAL" })).toEqual({ ok: true, advanced: 0, rejected: 2 });
    const rows = await prisma.application.findMany({ where: { intakeId }, orderBy: { orderNo: "asc" } });
    expect(rows.map((row) => [row.status, row.rejectedAtStage])).toEqual([
      ["REJECTED", "MEDICAL"],
      ["REJECTED", "MEDICAL"],
    ]);
  });
});

describe("corrections, flags and validation before finalize", () => {
  it("re-derives the outcome when a score is corrected, and reports unchanged entries", async () => {
    const { people } = await cohortAtAptitude(["MALE"]);
    const { applicationId } = people[0];
    expect(await aptitude(applicationId, 40)).toEqual({ ok: true });
    expect(await aptitude(applicationId, 40)).toEqual({ ok: false, error: "no_change" });
    expect(await aptitude(applicationId, 60)).toEqual({ ok: true });
    const result = await prisma.stageResult.findFirstOrThrow({ where: { applicationId, stage: "APTITUDE" } });
    expect(result).toMatchObject({ outcome: "PASSED", aptitudeScore: 60 });
  });

  it("keeps measurements when flagging, and needs a remark to resolve the flag", async () => {
    const { intakeId, people } = await cohortAtAptitude(["MALE"]);
    const { applicationId } = people[0];
    await aptitude(applicationId, 70);

    expect(await flagStageResult({ applicationId, stage: "APTITUDE", remark: "" })).toEqual({ ok: false, error: "invalid" });
    expect(await flagStageResult({ applicationId, stage: "APTITUDE", remark: "Possible cheating" })).toEqual({ ok: true });
    const flagged = await prisma.stageResult.findFirstOrThrow({ where: { applicationId, stage: "APTITUDE" } });
    expect(flagged).toMatchObject({ outcome: "FLAGGED", aptitudeScore: 70 });
    expect(await finalizeStage({ intakeId, stage: "APTITUDE" })).toMatchObject({
      ok: false,
      blockers: [{ code: "FLAGGED_RESULTS", count: 1 }],
    });

    expect(await aptitude(applicationId, 70)).toEqual({ ok: false, error: "remark_required" });
    expect(await aptitude(applicationId, 70, "Reviewed, score stands")).toEqual({ ok: true });
    const resolved = await prisma.stageResult.findFirstOrThrow({ where: { applicationId, stage: "APTITUDE" } });
    expect(resolved).toMatchObject({ outcome: "PASSED", aptitudeScore: 70, remark: "Reviewed, score stands" });
    expect(await finalizeStage({ intakeId, stage: "APTITUDE" })).toMatchObject({ ok: true });
  });

  it("only accepts results for the stage the applicant is at", async () => {
    const { people } = await cohortAtAptitude(["MALE"]);
    expect(await physical(people[0].applicationId, 700)).toEqual({ ok: false, error: "not_at_stage" });
    expect(await medical(people[0].applicationId)).toEqual({ ok: false, error: "not_at_stage" });
  });

  it("rejects out-of-range input, including a zero run time", async () => {
    const { people } = await cohortAtAptitude(["MALE"]);
    const { applicationId } = people[0];
    expect(await aptitude(applicationId, 101)).toEqual({ ok: false, error: "invalid" });
    expect(await aptitude(applicationId, -1)).toEqual({ ok: false, error: "invalid" });
    expect(await physical(applicationId, 0)).toEqual({ ok: false, error: "invalid" });
    expect(await medical(applicationId, { heightCm: 20 })).toEqual({ ok: false, error: "invalid" });
  });

  it("locks measured results after finalize", async () => {
    const { intakeId, people } = await cohortAtAptitude(["MALE"]);
    await aptitude(people[0].applicationId, 70);
    await finalizeStage({ intakeId, stage: "APTITUDE" });
    expect(await aptitude(people[0].applicationId, 10)).toEqual({ ok: false, error: "stage_finalized" });
    expect(await flagStageResult({ applicationId: people[0].applicationId, stage: "APTITUDE", remark: "Late" })).toEqual({
      ok: false,
      error: "stage_finalized",
    });
  });

  it("keeps other branches and applicants out of measured stages", async () => {
    const { people } = await cohortAtAptitude(["MALE"]);
    const navy = await createRecruiter("NAVY");
    signInAs(navy.id);
    expect(await aptitude(people[0].applicationId, 70)).toEqual({ ok: false, error: "forbidden" });
    expect(await flagStageResult({ applicationId: people[0].applicationId, stage: "APTITUDE", remark: "x" })).toEqual({
      ok: false,
      error: "forbidden",
    });
    signInAs(people[0].userId);
    expect(await aptitude(people[0].applicationId, 100)).toEqual({ ok: false, error: "forbidden" });
  });
});

describe("sensitive data stays out of audit, notifications, lists and applicant views", () => {
  it("never leaks medical values, doctor notes, scores or remarks", async () => {
    const { recruiterId, intakeId, people } = await cohortAtAptitude(["MALE"]);
    const { applicationId, userId } = people[0];
    await aptitude(applicationId, 77, "Secret aptitude remark");
    await finalizeStage({ intakeId, stage: "APTITUDE" });
    await medical(applicationId, { heightCm: 173, weightKg: 71.3, doctorNote: "Secret doctor note" });

    const everything = JSON.stringify([
      await prisma.auditLog.findMany(),
      await prisma.notification.findMany(),
    ]);
    for (const secret of ["Secret doctor note", "Secret aptitude remark", "71.3", "173"]) {
      expect(everything).not.toContain(secret);
    }
    const audit = await prisma.auditLog.findMany({ where: { action: "stage.result.enter" }, orderBy: { at: "asc" } });
    expect(audit.flatMap((entry) => entry.changedFields)).toEqual(
      expect.arrayContaining(["aptitudeScore", "heightCm", "weightKg", "fitForService", "doctorNote"]),
    );

    signInAs(recruiterId);
    const worklist = await listStageWorklist(intakeId, "MEDICAL", {});
    const listed = JSON.stringify(worklist);
    expect(listed).not.toContain("Secret doctor note");
    expect(listed).not.toContain("71.3");

    // The branch recruiter can open the detail; another branch and the applicant cannot.
    expect(await getStageResultDetail(applicationId, "MEDICAL")).toMatchObject({ heightCm: 173, weightKg: 71.3 });
    const navy = await createRecruiter("NAVY");
    signInAs(navy.id);
    expect(await getStageResultDetail(applicationId, "MEDICAL")).toBeNull();
    signInAs(userId);
    await expect(getStageResultDetail(applicationId, "MEDICAL")).rejects.toThrow();

    const progress = JSON.stringify(await getMyProgress(applicationId));
    for (const secret of ["Secret doctor note", "Secret aptitude remark", "71.3", "77"]) {
      expect(progress).not.toContain(secret);
    }
  });
});

describe("worklist after a stage is finalized", () => {
  it("lists everyone who has a result there, locked, including the rejected, and keeps measurements to the detail view", async () => {
    const { intakeId, people } = await cohortAtAptitude(["MALE", "MALE", "MALE"]);
    await aptitude(people[0].applicationId, 90);
    await aptitude(people[1].applicationId, 40);
    await aptitude(people[2].applicationId, 70);

    // Before finalize the worklist is the current stage only
    expect((await listStageWorklist(intakeId, "APTITUDE", {}))?.total).toBe(3);
    expect(await finalizeStage({ intakeId, stage: "APTITUDE" })).toEqual({ ok: true, advanced: 2, rejected: 1 });

    // Passers moved on and one is rejected, yet the finalized stage still lists all three, locked
    const finalized = await listStageWorklist(intakeId, "APTITUDE", {});
    expect(finalized?.total).toBe(3);
    expect(finalized?.items.map((row) => [row.outcome, row.locked])).toEqual([
      ["PASSED", true],
      ["FAILED", true],
      ["PASSED", true],
    ]);
    // No score in the list (matched as a JSON value, since random ids may contain "40")
    expect(JSON.stringify(finalized)).not.toMatch(/:40[,}]/);
    expect(JSON.stringify(finalized)).not.toContain("aptitudeScore");
    expect(await getStageResultDetail(people[1].applicationId, "APTITUDE")).toMatchObject({ aptitudeScore: 40, locked: true });

    // The next stage still lists only those currently at it (the rejected applicant is not there)
    const next = await listStageWorklist(intakeId, "MEDICAL", {});
    expect(next?.total).toBe(2);
  });
});
