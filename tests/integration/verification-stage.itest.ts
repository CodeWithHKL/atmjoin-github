import { beforeEach, describe, expect, it } from "vitest";
import { applyToIntake, withdrawApplication } from "@/app/actions/application";
import { createIntake, publishIntake, updateIntake } from "@/app/actions/intake";
import { enterStageResult, finalizeStage, setStageSchedule } from "@/app/actions/stage";
import { malaysiaToday } from "@/lib/clock";
import { prisma } from "@/lib/db";
import { getIntakeStageOverview, getMyProgress, listStageWorklist } from "@/lib/queries/stages";
import { createApplicant, createRecruiter, intakeInput, resetDatabase, signInAs } from "./helpers";

beforeEach(async () => {
  await resetDatabase();
});

function yesterday(): string {
  const date = new Date(`${malaysiaToday()}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - 1);
  return date.toISOString().slice(0, 10);
}

interface Cohort {
  recruiterId: string;
  intakeId: string;
  applicants: { userId: string; applicationId: string }[];
}

/** A published intake with `count` applicants, still open for applications. */
async function openCohort(count: number, branch: "ARMY" | "NAVY" = "ARMY"): Promise<Cohort> {
  const recruiter = await createRecruiter(branch);
  signInAs(recruiter.id);
  const created = await createIntake(intakeInput());
  if (!created.ok) throw new Error(`create failed: ${created.error}`);
  await publishIntake(created.intakeId);

  const applicants: Cohort["applicants"] = [];
  for (let index = 0; index < count; index += 1) {
    const user = await createApplicant(`app${index}`);
    signInAs(user.id);
    const applied = await applyToIntake(created.intakeId);
    if (!applied.ok) throw new Error(`apply failed: ${applied.error}`);
    applicants.push({ userId: user.id, applicationId: applied.applicationId });
  }
  signInAs(recruiter.id);
  return { recruiterId: recruiter.id, intakeId: created.intakeId, applicants };
}

async function closeIntake(intakeId: string): Promise<void> {
  const result = await updateIntake(intakeId, intakeInput({ closesAt: `${yesterday()}T23:59` }));
  if (!result.ok) throw new Error(`close failed: ${JSON.stringify(result)}`);
}

const verify = (applicationId: string, outcome: "PASSED" | "FAILED" | "FLAGGED" | "PENDING", remark?: string) =>
  enterStageResult({ applicationId, stage: "VERIFICATION", outcome, remark });

describe("Verification stage end to end", () => {
  it("runs result entry, flag resolution, the gate and the finalize transaction", async () => {
    const { intakeId, applicants } = await openCohort(4);
    const [a, b, c, d] = applicants;

    // Gate: still open for applications, and nothing has been decided yet.
    expect(await finalizeStage({ intakeId, stage: "VERIFICATION" })).toEqual({
      ok: false,
      error: "blocked",
      blockers: [{ code: "INTAKE_STILL_OPEN" }, { code: "PENDING_RESULTS", count: 4 }],
    });
    await closeIntake(intakeId);

    expect(await verify(a.applicationId, "PASSED")).toEqual({ ok: true });
    expect(await verify(b.applicationId, "PASSED")).toEqual({ ok: true });
    expect(await verify(c.applicationId, "FAILED")).toEqual({ ok: true });
    expect(await verify(a.applicationId, "PASSED")).toEqual({ ok: false, error: "no_change" });

    // Flags need a reason, and block finalize until resolved with one.
    expect(await verify(d.applicationId, "FLAGGED")).toEqual({ ok: false, error: "remark_required" });
    expect(await verify(d.applicationId, "FLAGGED", "Certificate unclear")).toEqual({ ok: true });
    expect(await finalizeStage({ intakeId, stage: "VERIFICATION" })).toEqual({
      ok: false,
      error: "blocked",
      blockers: [{ code: "FLAGGED_RESULTS", count: 1 }],
    });
    expect(await verify(d.applicationId, "PASSED")).toEqual({ ok: false, error: "remark_required" });
    expect(await verify(d.applicationId, "PASSED", "Original sighted at counter")).toEqual({ ok: true });

    const finalized = await finalizeStage({ intakeId, stage: "VERIFICATION" });
    expect(finalized).toEqual({ ok: true, advanced: 3, rejected: 1 });

    const rows = await prisma.application.findMany({
      where: { intakeId },
      include: { results: { orderBy: { stage: "asc" } } },
      orderBy: { orderNo: "asc" },
    });
    expect(rows.map((row) => [row.status, row.currentStage, row.rejectedAtStage])).toEqual([
      ["IN_PROGRESS", "APTITUDE", null],
      ["IN_PROGRESS", "APTITUDE", null],
      ["REJECTED", "VERIFICATION", "VERIFICATION"],
      ["IN_PROGRESS", "APTITUDE", null],
    ]);
    // Verification results lock; advancing applicants get a fresh PENDING Aptitude result.
    expect(rows[0].results.map((result) => [result.stage, result.outcome, result.lockedAt !== null])).toEqual([
      ["VERIFICATION", "PASSED", true],
      ["APTITUDE", "PENDING", false],
    ]);
    expect(rows[2].results).toHaveLength(1);
    expect(rows[0].results[0].enteredById).not.toBeNull();
    expect(rows[0].results[0].enteredAt).not.toBeNull();

    const stage = await prisma.intakeStage.findUniqueOrThrow({
      where: { intakeId_stage: { intakeId, stage: "VERIFICATION" } },
    });
    expect(stage.finalizedAt).not.toBeNull();

    // In-app notifications went to all four applicants, naming only the stage.
    const notifications = await prisma.notification.findMany({ orderBy: { kind: "asc" } });
    expect(notifications.map((notification) => notification.kind)).toEqual([
      "stage.passed",
      "stage.passed",
      "stage.passed",
      "stage.rejected",
    ]);

    // Audit trail: names of fields only, never remark text.
    const audits = await prisma.auditLog.findMany({ where: { action: { startsWith: "stage." } } });
    expect(audits.filter((entry) => entry.action === "stage.finalize")).toHaveLength(1);
    expect(JSON.stringify(audits)).not.toContain("Certificate unclear");
    expect(JSON.stringify(audits)).not.toContain("Original sighted");
  });

  it("locks everything after finalize", async () => {
    const { intakeId, applicants } = await openCohort(2);
    await closeIntake(intakeId);
    await verify(applicants[0].applicationId, "PASSED");
    await verify(applicants[1].applicationId, "FAILED");
    expect(await finalizeStage({ intakeId, stage: "VERIFICATION" })).toMatchObject({ ok: true });

    expect(await verify(applicants[1].applicationId, "PASSED")).toEqual({ ok: false, error: "stage_finalized" });
    expect(await finalizeStage({ intakeId, stage: "VERIFICATION" })).toEqual({
      ok: false,
      error: "blocked",
      blockers: [{ code: "ALREADY_FINALIZED" }],
    });
    expect(
      await setStageSchedule({ intakeId, stage: "VERIFICATION", scheduledOn: "2027-05-01", scheduledTime: null, venue: null }),
    ).toEqual({ ok: false, error: "stage_finalized" });
    // The close date can no longer be extended, and criteria stay frozen.
    expect(await updateIntake(intakeId, intakeInput({ closesAt: "2099-12-31T23:59" }))).toEqual({
      ok: false,
      error: "edit_blocked",
      reason: "CLOSE_EXTENSION_LOCKED",
    });
  });

  it("finalizes exactly once under a double submit", async () => {
    const { intakeId, applicants } = await openCohort(3);
    await closeIntake(intakeId);
    for (const applicant of applicants) await verify(applicant.applicationId, "PASSED");

    const results = await Promise.all([
      finalizeStage({ intakeId, stage: "VERIFICATION" }),
      finalizeStage({ intakeId, stage: "VERIFICATION" }),
      finalizeStage({ intakeId, stage: "VERIFICATION" }),
    ]);
    expect(results.filter((result) => result.ok)).toHaveLength(1);
    expect(await prisma.stageResult.count({ where: { stage: "APTITUDE" } })).toBe(3);
    expect(await prisma.notification.count()).toBe(3);
    expect(await prisma.auditLog.count({ where: { action: "stage.finalize" } })).toBe(1);
  });

  it("ignores withdrawn applicants in the gate and the transition", async () => {
    const { recruiterId, intakeId, applicants } = await openCohort(2);
    signInAs(applicants[1].userId);
    expect(await withdrawApplication(applicants[1].applicationId)).toEqual({ ok: true });
    signInAs(recruiterId);
    await closeIntake(intakeId);
    await verify(applicants[0].applicationId, "PASSED");

    expect(await verify(applicants[1].applicationId, "PASSED")).toEqual({ ok: false, error: "not_at_stage" });
    expect(await finalizeStage({ intakeId, stage: "VERIFICATION" })).toEqual({ ok: true, advanced: 1, rejected: 0 });
    const withdrawn = await prisma.application.findUniqueOrThrow({ where: { id: applicants[1].applicationId } });
    expect(withdrawn.status).toBe("WITHDRAWN");
    expect(withdrawn.currentStage).toBe("VERIFICATION");
  });

  it("keeps recruiters of other branches out", async () => {
    const { intakeId, applicants } = await openCohort(1);
    const navy = await createRecruiter("NAVY");
    signInAs(navy.id);
    expect(await verify(applicants[0].applicationId, "PASSED")).toEqual({ ok: false, error: "forbidden" });
    expect(await finalizeStage({ intakeId, stage: "VERIFICATION" })).toEqual({ ok: false, error: "forbidden" });
    expect(
      await setStageSchedule({ intakeId, stage: "VERIFICATION", scheduledOn: null, scheduledTime: null, venue: "Dewan" }),
    ).toEqual({ ok: false, error: "forbidden" });
    expect(await getIntakeStageOverview(intakeId)).toBeNull();
    expect(await listStageWorklist(intakeId, "VERIFICATION", {})).toBeNull();

    const applicant = await createApplicant("outsider");
    signInAs(applicant.id);
    expect(await verify(applicants[0].applicationId, "PASSED")).toEqual({ ok: false, error: "forbidden" });
  });

  it("leaves the last stage to final selection and validates stage names", async () => {
    const { intakeId } = await openCohort(1);
    expect(await finalizeStage({ intakeId, stage: "INTERVIEW" })).toEqual({ ok: false, error: "stage_not_supported" });
    expect(await finalizeStage({ intakeId: "x", stage: "BOGUS" })).toEqual({ ok: false, error: "invalid" });
  });

  it("sets a schedule, notifies applicants at the stage, and reports no-ops", async () => {
    const { intakeId } = await openCohort(2);
    const schedule = { intakeId, stage: "VERIFICATION", scheduledOn: "2027-05-01", scheduledTime: "08:30", venue: "Dewan Besar" };
    expect(await setStageSchedule(schedule)).toEqual({ ok: true });
    expect(await setStageSchedule(schedule)).toEqual({ ok: false, error: "no_change" });
    expect(await setStageSchedule({ ...schedule, scheduledTime: "25:99" })).toEqual({ ok: false, error: "invalid" });
    expect(await prisma.notification.count({ where: { kind: "schedule.set" } })).toBe(2);
    const audit = await prisma.auditLog.findFirstOrThrow({ where: { action: "stage.schedule.set" } });
    expect(audit.changedFields).toEqual(["scheduledOn", "scheduledTime", "venue"]);
  });
});

describe("what each role can see", () => {
  it("shows the recruiter counts, blockers and a paginated worklist", async () => {
    const { intakeId, applicants } = await openCohort(3);
    await verify(applicants[0].applicationId, "PASSED");
    await verify(applicants[1].applicationId, "FLAGGED", "Check original");

    const overview = await getIntakeStageOverview(intakeId);
    expect(overview?.[0]).toMatchObject({
      stage: "VERIFICATION",
      finalized: false,
      counts: { PENDING: 1, PASSED: 1, FAILED: 0, FLAGGED: 1 },
    });
    expect(overview?.[0].blockers.map((blocker) => blocker.code)).toEqual([
      "INTAKE_STILL_OPEN",
      "PENDING_RESULTS",
      "FLAGGED_RESULTS",
    ]);
    // Later stages are blocked because the earlier one is not finalized.
    expect(overview?.[1].blockers[0]).toEqual({ code: "PREVIOUS_STAGE_NOT_FINALIZED" });

    const worklist = await listStageWorklist(intakeId, "VERIFICATION", { outcome: "FLAGGED" });
    expect(worklist?.total).toBe(1);
    expect(worklist?.items[0]).toMatchObject({ applicantName: "Applicant app1", outcome: "FLAGGED", locked: false });
    expect(Object.keys(worklist!.items[0]).sort()).toEqual(
      ["applicantName", "applicationCode", "applicationId", "locked", "missingDocuments", "outcome", "remark"].sort(),
    );
  });

  it("shows the applicant results only after finalize, as passed or failed, and never others' data", async () => {
    const { recruiterId, intakeId, applicants } = await openCohort(2);
    const [pass, fail] = applicants;
    await setStageSchedule({ intakeId, stage: "VERIFICATION", scheduledOn: "2027-05-01", scheduledTime: "09:00", venue: "Dewan" });
    await closeIntake(intakeId);
    await verify(pass.applicationId, "PASSED");
    await verify(fail.applicationId, "FAILED", "Internal note");

    signInAs(pass.userId);
    const before = await getMyProgress(pass.applicationId);
    expect(before?.steps[0]).toEqual({ stage: "VERIFICATION", status: "IN_REVIEW" });
    expect(before?.schedule).toEqual({ scheduledOn: "2027-05-01", scheduledTime: "09:00", venue: "Dewan" });

    signInAs(recruiterId);
    await finalizeStage({ intakeId, stage: "VERIFICATION" });

    signInAs(pass.userId);
    const passed = await getMyProgress(pass.applicationId);
    expect(passed?.steps.map((step) => step.status)).toEqual(["PASSED", "IN_REVIEW", "UPCOMING", "UPCOMING", "UPCOMING"]);
    expect(passed?.currentStage).toBe("APTITUDE");
    // The Aptitude schedule has not been set yet, so everything reads TBA.
    expect(passed?.schedule).toEqual({ scheduledOn: null, scheduledTime: null, venue: null });

    signInAs(fail.userId);
    const failed = await getMyProgress(fail.applicationId);
    expect(failed).toMatchObject({ status: "REJECTED", rejectedAtStage: "VERIFICATION", schedule: null });
    expect(failed?.steps[0].status).toBe("FAILED");
    expect(JSON.stringify(failed)).not.toContain("Internal note");

    // An applicant cannot open someone else's application.
    expect(await getMyProgress(pass.applicationId)).toBeNull();
  });
});
