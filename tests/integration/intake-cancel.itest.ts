import { beforeEach, describe, expect, it } from "vitest";
import { cancelIntake, createIntake, publishIntake, updateIntake } from "@/app/actions/intake";
import { enterStageResult, finalizeStage } from "@/app/actions/stage";
import { addDays, malaysiaToday } from "@/lib/clock";
import { prisma } from "@/lib/db";
import { getMyProgress } from "@/lib/queries/stages";
import { applyConfirmed, createApplicant, createRecruiter, intakeInput, resetDatabase, signInAs } from "./helpers";

beforeEach(async () => {
  await resetDatabase();
});

const REASON = "Created with the wrong track by mistake.";

async function publishedIntake(recruiterId: string, title: string) {
  signInAs(recruiterId);
  const created = await createIntake(intakeInput({ title }), { acknowledgeOverlap: true });
  if (!created.ok) throw new Error("create failed");
  await publishIntake(created.intakeId);
  return created;
}

describe("cancel intake", () => {
  it("cancels, withdraws every live applicant, notifies them and frees their places", async () => {
    const recruiter = await createRecruiter("ARMY");
    const wrong = await publishedIntake(recruiter.id, "Wrong drive");
    const other = await publishedIntake(recruiter.id, "Other drive");
    const another = await publishedIntake(recruiter.id, "Another drive");

    const user = await createApplicant("cancelled-one");
    const second = await createApplicant("cancelled-two");
    signInAs(user.id);
    const applied = await applyConfirmed(wrong.intakeId);
    if (!applied.ok) throw new Error("apply failed");
    expect(await applyConfirmed(other.intakeId)).toMatchObject({ ok: true });
    // The cap of 2 is full: a third application is refused until a place is freed
    expect(await applyConfirmed(another.intakeId)).toMatchObject({ ok: false });
    signInAs(second.id);
    expect(await applyConfirmed(wrong.intakeId)).toMatchObject({ ok: true });

    signInAs(recruiter.id);
    expect(await cancelIntake({ intakeId: wrong.intakeId, reason: REASON, confirmCode: "WRONG-CODE" })).toEqual({
      ok: false,
      error: "not_confirmed",
    });
    expect(await cancelIntake({ intakeId: wrong.intakeId, reason: "short", confirmCode: wrong.code })).toEqual({
      ok: false,
      error: "invalid",
    });
    expect(await cancelIntake({ intakeId: wrong.intakeId, reason: REASON, confirmCode: wrong.code })).toEqual({
      ok: true,
      withdrawn: 2,
    });

    expect(await prisma.intake.findUniqueOrThrow({ where: { id: wrong.intakeId } })).toMatchObject({
      status: "CANCELLED",
      cancelReason: REASON,
    });
    expect(
      await prisma.application.count({ where: { intakeId: wrong.intakeId, status: "WITHDRAWN", withdrawnByCancel: true } }),
    ).toBe(2);
    expect(await prisma.notification.count({ where: { kind: "intake.cancelled" } })).toBe(2);
    expect(await prisma.auditLog.count({ where: { action: "intake.cancel" } })).toBe(1);
    expect(await prisma.auditLog.count({ where: { action: "application.withdraw_by_cancel" } })).toBe(2);
    // The free-text reason never reaches the audit log
    const audit = await prisma.auditLog.findFirstOrThrow({ where: { action: "intake.cancel" } });
    expect(JSON.stringify(audit)).not.toContain(REASON);

    // The applicant sees why, and the freed place lets them apply elsewhere
    signInAs(user.id);
    expect((await getMyProgress(applied.applicationId))?.cancelled).toEqual({ reason: REASON });
    expect(await applyConfirmed(another.intakeId)).toMatchObject({ ok: true });
    // Nobody can apply to it any more
    signInAs(second.id);
    expect(await applyConfirmed(wrong.intakeId)).toMatchObject({ ok: false });

    // Cancelling twice, and editing a cancelled intake, are refused
    signInAs(recruiter.id);
    expect(await cancelIntake({ intakeId: wrong.intakeId, reason: REASON, confirmCode: wrong.code })).toEqual({
      ok: false,
      error: "wrong_status",
    });
    expect(await updateIntake(wrong.intakeId, intakeInput({ title: "Renamed" }), { acknowledgeOverlap: true })).toMatchObject({
      ok: false,
    });
  });

  it("stays inside the recruiter's branch and outside drafts", async () => {
    const army = await createRecruiter("ARMY");
    const navy = await createRecruiter("NAVY");
    const published = await publishedIntake(army.id, "Army drive");
    signInAs(army.id);
    const draft = await createIntake(intakeInput({ title: "Draft drive" }), { acknowledgeOverlap: true });
    if (!draft.ok) throw new Error("create failed");
    expect(await cancelIntake({ intakeId: draft.intakeId, reason: REASON, confirmCode: draft.code })).toEqual({
      ok: false,
      error: "wrong_status",
    });

    signInAs(navy.id);
    expect(await cancelIntake({ intakeId: published.intakeId, reason: REASON, confirmCode: published.code })).toEqual({
      ok: false,
      error: "forbidden",
    });
    expect(await prisma.intake.findUniqueOrThrow({ where: { id: published.intakeId } })).toMatchObject({ status: "PUBLISHED" });
  });

  it("refuses once final selection has run, and result entry stops after a cancel", async () => {
    const recruiter = await createRecruiter("ARMY");
    const intake = await publishedIntake(recruiter.id, "Result drive");
    const user = await createApplicant("late-cancel");
    signInAs(user.id);
    const applied = await applyConfirmed(intake.intakeId);
    if (!applied.ok) throw new Error("apply failed");

    signInAs(recruiter.id);
    const yesterday = addDays(malaysiaToday(), -1);
    await updateIntake(intake.intakeId, intakeInput({ title: "Result drive", closesAt: `${yesterday}T23:59` }), {
      acknowledgeOverlap: true,
    });
    expect(await cancelIntake({ intakeId: intake.intakeId, reason: REASON, confirmCode: intake.code })).toMatchObject({
      ok: true,
      withdrawn: 1,
    });
    expect(await enterStageResult({ applicationId: applied.applicationId, stage: "VERIFICATION", outcome: "PASSED" })).toMatchObject({
      ok: false,
    });
    expect(await finalizeStage({ intakeId: intake.intakeId, stage: "VERIFICATION" })).toMatchObject({ ok: false });

    // An intake whose Interview stage is finalized can only be completed, never cancelled
    const finished = await publishedIntake(recruiter.id, "Finished drive");
    await prisma.intakeStage.updateMany({
      where: { intakeId: finished.intakeId, stage: "INTERVIEW" },
      data: { finalizedAt: new Date() },
    });
    signInAs(recruiter.id);
    expect(await cancelIntake({ intakeId: finished.intakeId, reason: REASON, confirmCode: finished.code })).toEqual({
      ok: false,
      error: "wrong_status",
    });
  });
});
