import { beforeEach, describe, expect, it } from "vitest";
import { completeIntake, createIntake, publishIntake, updateIntake } from "@/app/actions/intake";
import { finalizeInterview, promoteNextWaitlisted, promoteWaitlistedBatch, respondToOffer } from "@/app/actions/selection";
import { enterStageResult, finalizeStage } from "@/app/actions/stage";
import { addDays, malaysiaToday } from "@/lib/clock";
import { prisma } from "@/lib/db";
import { getSelectionSummary, listSelection, previewFinalSelection } from "@/lib/queries/selection";
import { getMyProgress } from "@/lib/queries/stages";
import {
  applyConfirmed,
  createApplicant,
  createRecruiter,
  intakeInput,
  resetDatabase,
  respondConfirmed,
  signInAs,
} from "./helpers";

beforeEach(async () => {
  await resetDatabase();
});

interface Person {
  userId: string;
  applicationId: string;
}

interface Cohort {
  recruiterId: string;
  intakeId: string;
  people: Person[];
}

/** A closed intake whose applicants have all passed the first four stages and sit at Interview. */
async function cohortAtInterview(count: number, quota: number, title = "Selection drive"): Promise<Cohort> {
  const recruiter = await createRecruiter("ARMY", `army-${title.replace(/\s/g, "")}`);
  signInAs(recruiter.id);
  const created = await createIntake(intakeInput({ title, quota }), { acknowledgeOverlap: true });
  if (!created.ok) throw new Error("create failed");
  await publishIntake(created.intakeId);

  const people: Person[] = [];
  for (let index = 0; index < count; index += 1) {
    const user = await createApplicant(`${title.replace(/\s/g, "")}-${index}`);
    signInAs(user.id);
    const applied = await applyConfirmed(created.intakeId);
    if (!applied.ok) throw new Error(`apply failed: ${applied.error}`);
    people.push({ userId: user.id, applicationId: applied.applicationId });
  }

  signInAs(recruiter.id);
  const yesterday = addDays(malaysiaToday(), -1);
  const closed = await updateIntake(created.intakeId, intakeInput({ title, quota, closesAt: `${yesterday}T23:59` }), {
    acknowledgeOverlap: true,
  });
  if (!closed.ok) throw new Error("close failed");

  const intakeId = created.intakeId;
  for (const person of people) {
    await enterStageResult({ applicationId: person.applicationId, stage: "VERIFICATION", outcome: "PASSED" });
  }
  await finalizeStage({ intakeId, stage: "VERIFICATION" });
  for (const person of people) await enterStageResult({ applicationId: person.applicationId, stage: "APTITUDE", score: 80 });
  await finalizeStage({ intakeId, stage: "APTITUDE" });
  for (const person of people) {
    await enterStageResult({ applicationId: person.applicationId, stage: "MEDICAL", heightCm: 170, weightKg: 70, fitForService: true });
  }
  await finalizeStage({ intakeId, stage: "MEDICAL" });
  for (const person of people) {
    await enterStageResult({ applicationId: person.applicationId, stage: "PHYSICAL", runSeconds: 700, pushUps: 40, sitUps: 40 });
  }
  expect(await finalizeStage({ intakeId, stage: "PHYSICAL" })).toMatchObject({ ok: true, advanced: count });
  return { recruiterId: recruiter.id, intakeId, people };
}

const interview = (applicationId: string, score: number, outcome: "PASSED" | "FAILED" = "PASSED") =>
  enterStageResult({ applicationId, stage: "INTERVIEW", score, outcome });

/** Interview scores 90, 80, 70... so rank follows application order. */
async function scoreInterviews(cohort: Cohort, failIndexes: number[] = []) {
  for (const [index, person] of cohort.people.entries()) {
    await interview(person.applicationId, 90 - index * 10, failIndexes.includes(index) ? "FAILED" : "PASSED");
  }
}

async function confirmedSelection(count = 6, quota = 2, failIndexes: number[] = [5], title = "Selection drive") {
  const cohort = await cohortAtInterview(count, quota, title);
  await scoreInterviews(cohort, failIndexes);
  const preview = await previewFinalSelection(cohort.intakeId, {});
  if (!preview?.ok) throw new Error("preview failed");
  const result = await finalizeInterview({ intakeId: cohort.intakeId, fingerprint: preview.fingerprint });
  if (!result.ok) throw new Error(`finalize failed: ${result.error}`);
  return cohort;
}

describe("preview and confirm", () => {
  it("previews without writing, then confirms: top quota selected, next waitlisted, rest rejected", async () => {
    const cohort = await cohortAtInterview(6, 2);
    await scoreInterviews(cohort, [5]);

    const preview = await previewFinalSelection(cohort.intakeId, {});
    expect(preview).toMatchObject({ ok: true, counts: { SELECTED: 2, WAITLISTED: 2, REJECTED: 2 } });
    if (!preview?.ok) return;
    // The preview wrote nothing.
    expect(await prisma.application.count({ where: { status: "IN_PROGRESS" } })).toBe(6);
    expect(preview.rows.items.slice(0, 2).map((row) => [row.rank, row.decision])).toEqual([
      [1, "SELECTED"],
      [2, "SELECTED"],
    ]);
    expect(Object.keys(preview.rows.items[0]).sort()).toEqual(
      ["applicantName", "applicationCode", "applicationId", "decision", "rank", "reason", "totalPoints"].sort(),
    );

    const confirmed = await finalizeInterview({ intakeId: cohort.intakeId, fingerprint: preview.fingerprint });
    expect(confirmed).toEqual({ ok: true, selected: 2, waitlisted: 2, rejected: 2 });

    const rows = await prisma.application.findMany({ where: { intakeId: cohort.intakeId }, orderBy: { orderNo: "asc" } });
    expect(rows.map((row) => [row.status, row.rank, row.rejectedAtStage])).toEqual([
      ["SELECTED", 1, null],
      ["SELECTED", 2, null],
      ["WAITLISTED", 3, null],
      ["WAITLISTED", 4, null],
      ["REJECTED", null, "INTERVIEW"],
      ["REJECTED", null, "INTERVIEW"],
    ]);
    // Selected applicants get a pending offer that ends OFFER_WINDOW_DAYS from today; the waitlist has none yet.
    expect(rows[0]).toMatchObject({ offerResponse: "PENDING" });
    expect(rows[0].offerDeadline?.toISOString().slice(0, 10)).toBe(addDays(malaysiaToday(), 14));
    expect(rows[2].offerResponse).toBeNull();

    const stage = await prisma.intakeStage.findUniqueOrThrow({
      where: { intakeId_stage: { intakeId: cohort.intakeId, stage: "INTERVIEW" } },
    });
    expect(stage.finalizedAt).not.toBeNull();
    expect(await prisma.stageResult.count({ where: { stage: "INTERVIEW", lockedAt: null } })).toBe(0);
    const kinds = (await prisma.notification.findMany({ where: { kind: { startsWith: "selection." } } })).map((n) => n.kind).sort();
    expect(kinds).toEqual([
      "selection.rejected",
      "selection.rejected",
      "selection.selected",
      "selection.selected",
      "selection.waitlisted",
      "selection.waitlisted",
    ]);
    const audit = await prisma.auditLog.findFirstOrThrow({ where: { action: "selection.finalize" } });
    expect(audit.remark).toBe("selected 2, waitlisted 2, rejected 2");

    expect(await interview(cohort.people[0].applicationId, 10)).toEqual({ ok: false, error: "stage_finalized" });
    // Intake can now be completed.
    expect(await completeIntake(cohort.intakeId)).toEqual({ ok: true });
  });

  it("blocks while interview results are pending or flagged", async () => {
    const cohort = await cohortAtInterview(2, 1);
    expect(await previewFinalSelection(cohort.intakeId, {})).toEqual({
      ok: false,
      blockers: [{ code: "PENDING_RESULTS", count: 2 }],
    });
    expect(await finalizeInterview({ intakeId: cohort.intakeId, fingerprint: "a".repeat(64) })).toEqual({
      ok: false,
      error: "blocked",
      blockers: [{ code: "PENDING_RESULTS", count: 2 }],
    });
  });

  it("refuses to confirm a preview that has gone stale, and writes nothing", async () => {
    const cohort = await cohortAtInterview(3, 1);
    await scoreInterviews(cohort);
    const preview = await previewFinalSelection(cohort.intakeId, {});
    if (!preview?.ok) throw new Error("preview failed");

    // A result is corrected after the preview: the second applicant now outranks the first.
    await interview(cohort.people[1].applicationId, 99);
    expect(await finalizeInterview({ intakeId: cohort.intakeId, fingerprint: preview.fingerprint })).toEqual({
      ok: false,
      error: "preview_changed",
    });
    expect(await prisma.application.count({ where: { status: "IN_PROGRESS" } })).toBe(3);

    const fresh = await previewFinalSelection(cohort.intakeId, {});
    if (!fresh?.ok) throw new Error("preview failed");
    expect(await finalizeInterview({ intakeId: cohort.intakeId, fingerprint: fresh.fingerprint })).toMatchObject({ ok: true });
    const winner = await prisma.application.findUniqueOrThrow({ where: { id: cohort.people[1].applicationId } });
    expect(winner.status).toBe("SELECTED");
  });

  it("confirms exactly once under a double submit", async () => {
    const cohort = await cohortAtInterview(3, 1);
    await scoreInterviews(cohort);
    const preview = await previewFinalSelection(cohort.intakeId, {});
    if (!preview?.ok) throw new Error("preview failed");
    const input = { intakeId: cohort.intakeId, fingerprint: preview.fingerprint };
    const results = await Promise.all([finalizeInterview(input), finalizeInterview(input), finalizeInterview(input)]);
    expect(results.filter((result) => result.ok)).toHaveLength(1);
    expect(await prisma.auditLog.count({ where: { action: "selection.finalize" } })).toBe(1);
    expect(await prisma.application.count({ where: { status: "SELECTED" } })).toBe(1);
  });

  it("keeps other branches and applicants out", async () => {
    const cohort = await cohortAtInterview(2, 1);
    await scoreInterviews(cohort);
    const preview = await previewFinalSelection(cohort.intakeId, {});
    if (!preview?.ok) throw new Error("preview failed");

    const navy = await createRecruiter("NAVY");
    signInAs(navy.id);
    expect(await previewFinalSelection(cohort.intakeId, {})).toBeNull();
    expect(await getSelectionSummary(cohort.intakeId)).toBeNull();
    expect(await listSelection(cohort.intakeId, {})).toBeNull();
    expect(await finalizeInterview({ intakeId: cohort.intakeId, fingerprint: preview.fingerprint })).toEqual({
      ok: false,
      error: "forbidden",
    });
    signInAs(cohort.people[0].userId);
    expect(await finalizeInterview({ intakeId: cohort.intakeId, fingerprint: preview.fingerprint })).toEqual({
      ok: false,
      error: "forbidden",
    });
  });
});

describe("offer response", () => {
  it("lets a selected applicant accept or decline once", async () => {
    const cohort = await confirmedSelection();
    signInAs(cohort.people[1].userId);
    // Without the intake's own code from the confirmation, nothing is recorded
    expect(
      await respondToOffer({ applicationId: cohort.people[1].applicationId, response: "DECLINED", confirmCode: "INT-X" }),
    ).toEqual({ ok: false, error: "not_confirmed" });
    expect(await respondConfirmed(cohort.people[1].applicationId, "DECLINED")).toMatchObject({ ok: true });
    expect(await respondConfirmed(cohort.people[1].applicationId, "ACCEPTED")).toEqual({
      ok: false,
      error: "already_responded",
    });
    signInAs(cohort.people[0].userId);
    expect(await respondConfirmed(cohort.people[0].applicationId, "ACCEPTED")).toEqual({
      ok: true,
      withdrawnOthers: 0,
    });
  });

  it("does not let waitlisted, rejected or other applicants respond", async () => {
    const cohort = await confirmedSelection();
    signInAs(cohort.people[2].userId);
    expect(await respondConfirmed(cohort.people[2].applicationId, "ACCEPTED")).toEqual({
      ok: false,
      error: "not_selected",
    });
    signInAs(cohort.people[5].userId);
    expect(await respondConfirmed(cohort.people[5].applicationId, "ACCEPTED")).toEqual({
      ok: false,
      error: "not_selected",
    });
    signInAs(cohort.people[1].userId);
    expect(await respondConfirmed(cohort.people[0].applicationId, "ACCEPTED")).toEqual({
      ok: false,
      error: "not_found",
    });
  });

  it("closes the offer after the deadline day and shows NO_RESPONSE to the applicant", async () => {
    const cohort = await confirmedSelection();
    const { applicationId, userId } = cohort.people[0];
    const today = malaysiaToday();
    // Deadline is today: still open all day.
    await prisma.application.update({ where: { id: applicationId }, data: { offerDeadline: new Date(`${today}T00:00:00Z`) } });
    signInAs(userId);
    expect((await getMyProgress(applicationId))?.offer).toEqual({ state: "PENDING", deadline: today });
    // Deadline was yesterday: lapsed.
    const yesterday = addDays(today, -1);
    await prisma.application.update({ where: { id: applicationId }, data: { offerDeadline: new Date(`${yesterday}T00:00:00Z`) } });
    expect((await getMyProgress(applicationId))?.offer).toEqual({ state: "NO_RESPONSE", deadline: yesterday });
    expect(await respondConfirmed(applicationId, "ACCEPTED")).toEqual({ ok: false, error: "deadline_passed" });
    // The stored response is untouched: NO_RESPONSE is derived, never written.
    const stored = await prisma.application.findUniqueOrThrow({ where: { id: applicationId } });
    expect(stored).toMatchObject({ status: "SELECTED", offerResponse: "PENDING" });
  });

  it("withdraws the applicant's other applications on acceptance, freeing places elsewhere", async () => {
    const first = await confirmedSelection(3, 1, []);
    // The first-ranked applicant also applies to a second, still-running intake.
    const second = await cohortAtInterview(1, 1, "Second drive");
    const twin = await prisma.applicantProfile.findFirstOrThrow({ where: { user: { id: first.people[0].userId } } });
    const extra = await prisma.application.update({
      where: { id: second.people[0].applicationId },
      data: { applicantId: twin.id },
    });
    expect(extra.status).toBe("IN_PROGRESS");

    signInAs(first.people[0].userId);
    expect(await respondConfirmed(first.people[0].applicationId, "ACCEPTED")).toEqual({
      ok: true,
      withdrawnOthers: 1,
    });
    const other = await prisma.application.findUniqueOrThrow({ where: { id: second.people[0].applicationId } });
    expect(other).toMatchObject({ status: "WITHDRAWN" });
    expect(other.withdrawnAt).not.toBeNull();
    expect(await prisma.auditLog.count({ where: { action: "application.withdraw.on_accept" } })).toBe(1);
  });

  it("accepts only one of two simultaneous offers", async () => {
    const a = await confirmedSelection(2, 1, []);
    const twinProfile = await prisma.applicantProfile.findFirstOrThrow({ where: { user: { id: a.people[0].userId } } });
    const b = await cohortAtInterview(1, 1, "Other drive");
    await prisma.application.update({ where: { id: b.people[0].applicationId }, data: { applicantId: twinProfile.id } });
    // Give the same applicant a live offer in the second intake too.
    await prisma.application.update({
      where: { id: b.people[0].applicationId },
      data: {
        status: "SELECTED",
        offerResponse: "PENDING",
        offerDeadline: new Date(`${addDays(malaysiaToday(), 5)}T00:00:00Z`),
      },
    });
    signInAs(a.people[0].userId);
    const results = await Promise.all([
      respondConfirmed(a.people[0].applicationId, "ACCEPTED"),
      respondConfirmed(b.people[0].applicationId, "ACCEPTED"),
    ]);
    expect(results.filter((result) => result.ok)).toHaveLength(1);
    const accepted = await prisma.application.count({
      where: { applicantId: twinProfile.id, status: "SELECTED", offerResponse: "ACCEPTED" },
    });
    expect(accepted).toBe(1);
  });
});

describe("waitlist promotion", () => {
  it("promotes the next waitlisted applicant only when a place is free", async () => {
    const cohort = await confirmedSelection(6, 2, [5]);
    await signInAsRecruiter(cohort);
    expect(await getSelectionSummary(cohort.intakeId)).toMatchObject({ quota: 2, heldPlaces: 2, freePlaces: 0, waitlisted: 2 });
    expect(await promoteNextWaitlisted({ intakeId: cohort.intakeId })).toEqual({ ok: false, error: "no_free_place" });

    signInAs(cohort.people[0].userId);
    await respondConfirmed(cohort.people[0].applicationId, "DECLINED");

    await signInAsRecruiter(cohort);
    expect(await getSelectionSummary(cohort.intakeId)).toMatchObject({ freePlaces: 1, nextWaitlistedId: cohort.people[2].applicationId });
    // A stale click aimed at the second waitlisted applicant fails safely.
    expect(await promoteNextWaitlisted({ intakeId: cohort.intakeId, applicationId: cohort.people[3].applicationId })).toEqual({
      ok: false,
      error: "not_next",
    });
    expect(await promoteNextWaitlisted({ intakeId: cohort.intakeId, applicationId: cohort.people[2].applicationId })).toEqual({
      ok: true,
      applicationId: cohort.people[2].applicationId,
    });
    const promoted = await prisma.application.findUniqueOrThrow({ where: { id: cohort.people[2].applicationId } });
    expect(promoted).toMatchObject({ status: "SELECTED", offerResponse: "PENDING", rank: 3 });
    expect(promoted.promotedAt).not.toBeNull();
    expect(promoted.offerDeadline?.toISOString().slice(0, 10)).toBe(addDays(malaysiaToday(), 14));

    // Promoting the same applicant again, or any other while full, fails safely.
    expect(await promoteNextWaitlisted({ intakeId: cohort.intakeId, applicationId: cohort.people[2].applicationId })).toEqual({
      ok: false,
      error: "no_free_place",
    });
    expect(await prisma.notification.count({ where: { kind: "selection.promoted" } })).toBe(1);
  });

  it("gives two recruiters racing for one free place exactly one promotion", async () => {
    const cohort = await confirmedSelection(6, 2, [5]);
    signInAs(cohort.people[0].userId);
    await respondConfirmed(cohort.people[0].applicationId, "DECLINED");
    await signInAsRecruiter(cohort);
    const results = await Promise.all([
      promoteNextWaitlisted({ intakeId: cohort.intakeId, applicationId: cohort.people[2].applicationId }),
      promoteNextWaitlisted({ intakeId: cohort.intakeId, applicationId: cohort.people[2].applicationId }),
      promoteNextWaitlisted({ intakeId: cohort.intakeId }),
    ]);
    expect(results.filter((result) => result.ok)).toHaveLength(1);
    // The decliner keeps status SELECTED with a DECLINED offer; two places are held, not three.
    expect(
      await prisma.application.count({
        where: { intakeId: cohort.intakeId, status: "SELECTED", offerResponse: { not: "DECLINED" } },
      }),
    ).toBe(2);
  });

  it("treats a lapsed offer as a free place, without any scheduled job", async () => {
    const cohort = await confirmedSelection(6, 2, [5]);
    const yesterday = addDays(malaysiaToday(), -1);
    await prisma.application.update({
      where: { id: cohort.people[1].applicationId },
      data: { offerDeadline: new Date(`${yesterday}T00:00:00Z`) },
    });
    await signInAsRecruiter(cohort);
    expect(await promoteNextWaitlisted({ intakeId: cohort.intakeId })).toMatchObject({ ok: true });
    // The lapsed application is still stored as SELECTED/PENDING; only reads treat it as lapsed.
    const lapsed = await prisma.application.findUniqueOrThrow({ where: { id: cohort.people[1].applicationId } });
    expect(lapsed).toMatchObject({ status: "SELECTED", offerResponse: "PENDING" });
    const listed = await listSelection(cohort.intakeId, { status: "SELECTED" });
    expect(listed?.items.find((row) => row.applicationId === cohort.people[1].applicationId)?.offer).toBe("NO_RESPONSE");
  });

  it("stops promoting once the intake is completed, and reports an empty waitlist", async () => {
    const cohort = await confirmedSelection(3, 1, []);
    signInAs(cohort.people[0].userId);
    await respondConfirmed(cohort.people[0].applicationId, "DECLINED");
    await signInAsRecruiter(cohort);
    expect(await completeIntake(cohort.intakeId)).toEqual({ ok: true });
    expect(await promoteNextWaitlisted({ intakeId: cohort.intakeId })).toEqual({ ok: false, error: "intake_not_published" });

    const small = await confirmedSelection(1, 1, [], "Tiny drive");
    signInAs(small.people[0].userId);
    await respondConfirmed(small.people[0].applicationId, "DECLINED");
    await signInAsRecruiter(small);
    expect(await promoteNextWaitlisted({ intakeId: small.intakeId })).toEqual({ ok: false, error: "waitlist_empty" });
  });

  it("keeps other branches out", async () => {
    const cohort = await confirmedSelection(3, 1, []);
    const navy = await createRecruiter("NAVY");
    signInAs(navy.id);
    expect(await promoteNextWaitlisted({ intakeId: cohort.intakeId })).toEqual({ ok: false, error: "forbidden" });
  });
});

describe("what applicants see", () => {
  it("shows the offer and outcome but never rank, points or scores", async () => {
    const cohort = await confirmedSelection();
    signInAs(cohort.people[0].userId);
    const selected = await getMyProgress(cohort.people[0].applicationId);
    expect(selected).toMatchObject({ status: "SELECTED", offer: { state: "PENDING" } });
    signInAs(cohort.people[2].userId);
    const waitlisted = await getMyProgress(cohort.people[2].applicationId);
    expect(waitlisted).toMatchObject({ status: "WAITLISTED", offer: null });
    signInAs(cohort.people[5].userId);
    const rejected = await getMyProgress(cohort.people[5].applicationId);
    expect(rejected).toMatchObject({ status: "REJECTED", rejectedAtStage: "INTERVIEW" });
    const shown = JSON.stringify([selected, waitlisted, rejected]);
    expect(shown).not.toMatch(/rank|points|score/i);
  });
});

describe("batch waitlist promotion", () => {
  it("promotes a chosen number in ranking order, then fills what is left, never above the free places", async () => {
    const cohort = await confirmedSelection(10, 4, [9]);
    for (const index of [0, 1, 2]) {
      signInAs(cohort.people[index].userId);
      await respondConfirmed(cohort.people[index].applicationId, "DECLINED");
    }
    await signInAsRecruiter(cohort);
    expect(await getSelectionSummary(cohort.intakeId)).toMatchObject({ freePlaces: 3, waitlisted: 4 });

    expect(await promoteWaitlistedBatch({ intakeId: cohort.intakeId, count: 4 })).toEqual({ ok: false, error: "too_many" });
    expect(await promoteWaitlistedBatch({ intakeId: cohort.intakeId, count: 0 })).toEqual({ ok: false, error: "invalid" });
    expect(await prisma.application.count({ where: { intakeId: cohort.intakeId, status: "WAITLISTED" } })).toBe(4);

    expect(await promoteWaitlistedBatch({ intakeId: cohort.intakeId, count: 2 })).toEqual({ ok: true, promoted: 2 });
    const promotedIds = (
      await prisma.application.findMany({ where: { intakeId: cohort.intakeId, promotedAt: { not: null } }, select: { id: true } })
    ).map((row) => row.id);
    expect(promotedIds.sort()).toEqual([cohort.people[4].applicationId, cohort.people[5].applicationId].sort());

    expect(await promoteWaitlistedBatch({ intakeId: cohort.intakeId })).toEqual({ ok: true, promoted: 1 });
    expect(await promoteWaitlistedBatch({ intakeId: cohort.intakeId })).toEqual({ ok: false, error: "no_free_place" });
    expect(await prisma.notification.count({ where: { kind: "selection.promoted" } })).toBe(3);
    expect(await prisma.auditLog.count({ where: { action: "selection.promote" } })).toBe(3);
    expect(await prisma.application.count({ where: { intakeId: cohort.intakeId, status: "WAITLISTED" } })).toBe(1);
  });

  it("fills only as many as the waitlist can cover, and refuses an explicit count it cannot", async () => {
    const cohort = await confirmedSelection(4, 2, []);
    for (const index of [0, 1]) {
      signInAs(cohort.people[index].userId);
      await respondConfirmed(cohort.people[index].applicationId, "DECLINED");
    }
    await signInAsRecruiter(cohort);
    // 2 free places, but only 2 waitlisted: asking for 3 is over the free places; fill takes both
    expect(await promoteWaitlistedBatch({ intakeId: cohort.intakeId, count: 3 })).toEqual({ ok: false, error: "too_many" });
    expect(await promoteWaitlistedBatch({ intakeId: cohort.intakeId })).toEqual({ ok: true, promoted: 2 });
  });

  it("gives two racing fills one batch, and turns away another branch", async () => {
    const cohort = await confirmedSelection(8, 3, []);
    for (const index of [0, 1, 2]) {
      signInAs(cohort.people[index].userId);
      await respondConfirmed(cohort.people[index].applicationId, "DECLINED");
    }
    await signInAsRecruiter(cohort);
    const results = await Promise.all([
      promoteWaitlistedBatch({ intakeId: cohort.intakeId }),
      promoteWaitlistedBatch({ intakeId: cohort.intakeId }),
    ]);
    expect(results.filter((result) => result.ok)).toHaveLength(1);
    expect(await prisma.application.count({ where: { intakeId: cohort.intakeId, promotedAt: { not: null } } })).toBe(3);

    const navy = await createRecruiter("NAVY");
    signInAs(navy.id);
    expect(await promoteWaitlistedBatch({ intakeId: cohort.intakeId })).toEqual({ ok: false, error: "forbidden" });
  });
});

async function signInAsRecruiter(cohort: Cohort): Promise<void> {
  signInAs(cohort.recruiterId);
}
