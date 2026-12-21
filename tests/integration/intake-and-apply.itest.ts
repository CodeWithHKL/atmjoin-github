import { beforeEach, describe, expect, it } from "vitest";
import { applyToIntake, withdrawApplication } from "@/app/actions/application";
import { createIntake, deleteDraftIntake, publishIntake, updateIntake } from "@/app/actions/intake";
import { saveApplicantProfile } from "@/app/actions/profile";
import { prisma } from "@/lib/db";
import { getApplicantSummary, getSubmittedApplicantDetails } from "@/lib/queries/recruiter-applicant";
import { getMyActiveApplicationCount } from "@/lib/queries/applications";
import { getApplyPanelState, getPublicIntakeDetail, listAppliedIntakeIds } from "@/lib/queries/intake-detail";
import { getBranchIntake } from "@/lib/queries/recruiter-intake";
import { listOpenIntakeCriteria, listPublicIntakes } from "@/lib/queries/intakes";
import { applyConfirmed, createApplicant, createRecruiter, intakeInput, resetDatabase, signInAs, withdrawConfirmed } from "./helpers";

beforeEach(async () => {
  await resetDatabase();
});

async function publishedIntake(recruiterId: string, title: string, overrides = {}) {
  signInAs(recruiterId);
  const created = await createIntake(intakeInput({ title, ...overrides }), { acknowledgeOverlap: true });
  if (!created.ok) throw new Error(`create failed: ${created.error}`);
  const published = await publishIntake(created.intakeId);
  if (!published.ok) throw new Error("publish failed");
  return created;
}

describe("intake lifecycle", () => {
  it("creates a draft with system code, five stages and both benchmarks", async () => {
    const recruiter = await createRecruiter("ARMY");
    signInAs(recruiter.id);
    const created = await createIntake(intakeInput());
    expect(created).toMatchObject({ ok: true });
    if (!created.ok) return;
    expect(created.code).toMatch(/^INT-ARMY-2000-0001$/);
    const stored = await prisma.intake.findUniqueOrThrow({
      where: { id: created.intakeId },
      include: { stages: true, benchmarks: true },
    });
    expect(stored.status).toBe("DRAFT");
    expect(stored.stages).toHaveLength(5);
    expect(stored.benchmarks).toHaveLength(2);
  });

  it("rejects a reused title in the same branch, case-insensitively", async () => {
    const recruiter = await createRecruiter("ARMY");
    signInAs(recruiter.id);
    await createIntake(intakeInput({ title: "Same Title" }));
    expect(await createIntake(intakeInput({ title: "same title" }))).toEqual({ ok: false, error: "title_taken" });
    const navy = await createRecruiter("NAVY");
    signInAs(navy.id);
    expect(await createIntake(intakeInput({ title: "same title" }))).toMatchObject({ ok: true });
  });

  it("warns about an overlapping published intake of the same branch and track until acknowledged", async () => {
    const recruiter = await createRecruiter("ARMY");
    await publishedIntake(recruiter.id, "First drive");
    signInAs(recruiter.id);
    const warned = await createIntake(intakeInput({ title: "Second drive" }));
    expect(warned).toMatchObject({ ok: false, error: "overlap" });
    expect(await createIntake(intakeInput({ title: "Second drive" }), { acknowledgeOverlap: true })).toMatchObject({
      ok: true,
    });
    // A different track does not overlap.
    expect(
      await createIntake(
        intakeInput({ title: "Enlist drive", track: "ENLISTMENT", minEducation: "SPM", minCgpa: null }),
      ),
    ).toMatchObject({ ok: true });
  });

  it("blocks a recruiter from touching another branch's intake", async () => {
    const army = await createRecruiter("ARMY");
    const navy = await createRecruiter("NAVY");
    const created = await publishedIntake(army.id, "Army drive");
    signInAs(navy.id);
    expect(await updateIntake(created.intakeId, intakeInput({ title: "Hijacked" }))).toEqual({
      ok: false,
      error: "forbidden",
    });
    expect(await publishIntake(created.intakeId)).toEqual({ ok: false, error: "forbidden" });
    expect(await deleteDraftIntake(created.intakeId)).toEqual({ ok: false, error: "forbidden" });
  });

  it("denies applicants and anonymous users", async () => {
    const applicant = await createApplicant("a1");
    signInAs(applicant.id);
    expect(await createIntake(intakeInput())).toEqual({ ok: false, error: "forbidden" });
    signInAs(null);
    expect(await createIntake(intakeInput())).toEqual({ ok: false, error: "forbidden" });
  });

  it("freezes criteria once an application exists but allows the close date to move", async () => {
    const recruiter = await createRecruiter("ARMY");
    const created = await publishedIntake(recruiter.id, "Frozen drive");
    const applicant = await createApplicant("a1");
    signInAs(applicant.id);
    expect(await applyConfirmed(created.intakeId)).toMatchObject({ ok: true });

    signInAs(recruiter.id);
    expect(await updateIntake(created.intakeId, intakeInput({ title: "Frozen drive", ageMax: 35 }))).toEqual({
      ok: false,
      error: "edit_blocked",
      reason: "CRITERIA_LOCKED",
    });
    expect(
      await updateIntake(created.intakeId, intakeInput({ title: "Frozen drive", closesAt: "2099-06-30T23:59", quota: 50 })),
    ).toEqual({ ok: true });
    expect(await deleteDraftIntake(created.intakeId)).toEqual({ ok: false, error: "wrong_status" });
  });

  it("audits changed field names, never values", async () => {
    const recruiter = await createRecruiter("ARMY");
    const created = await publishedIntake(recruiter.id, "Audited drive");
    await updateIntake(created.intakeId, intakeInput({ title: "Audited drive", quota: 7342 }));
    const entry = await prisma.auditLog.findFirstOrThrow({ where: { action: "intake.update" } });
    expect(entry.changedFields).toEqual(["quota"]);
    // Ids are random, so leave them out of the comparison.
    const visible = { action: entry.action, changedFields: entry.changedFields, remark: entry.remark };
    expect(JSON.stringify(visible)).not.toContain("7342");
  });
});

describe("public listing", () => {
  it("shows only published intakes, with closed ones behind the archive filter", async () => {
    const recruiter = await createRecruiter("ARMY");
    await publishedIntake(recruiter.id, "Open drive");
    await publishedIntake(recruiter.id, "Closed drive", { opensAt: "2000-01-01T00:00", closesAt: "2000-02-01T23:59", track: "SPECIALIST" });
    signInAs(recruiter.id);
    await createIntake(intakeInput({ title: "Hidden draft", track: "ENLISTMENT", minEducation: "SPM", minCgpa: null }));

    const current = await listPublicIntakes({});
    expect(current.items.map((item) => item.title)).toEqual(["Open drive"]);
    const archived = await listPublicIntakes({ archive: "true" });
    expect(archived.items.map((item) => item.title)).toEqual(["Closed drive"]);
  });

  it("filters by status, orders by closing date and pages with a custom size", async () => {
    const recruiter = await createRecruiter("ARMY");
    await publishedIntake(recruiter.id, "Closes late", { closesAt: "2099-12-31T23:59" });
    await publishedIntake(recruiter.id, "Closes early", { closesAt: "2099-06-30T23:59", track: "SPECIALIST" });
    await publishedIntake(recruiter.id, "Opens later", { opensAt: "2098-01-01T00:00", closesAt: "2098-02-01T23:59", track: "ENLISTMENT", minEducation: "SPM", minCgpa: null });

    const titles = async (filters: object) => (await listPublicIntakes(filters)).items.map((item) => item.title);
    expect(await titles({})).toEqual(["Opens later", "Closes early", "Closes late"]);
    expect(await titles({ status: "open" })).toEqual(["Closes early", "Closes late"]);
    expect(await titles({ status: "soon" })).toEqual(["Opens later"]);
    expect(await titles({ status: "closed" })).toEqual([]);

    const firstPage = await listPublicIntakes({}, 2);
    expect(firstPage).toMatchObject({ total: 3, pageSize: 2, pageCount: 2 });
    expect(firstPage.items).toHaveLength(2);
  });

  it("gives Find Your Fit the criteria of intakes open now only, without staff data", async () => {
    const recruiter = await createRecruiter("ARMY");
    await publishedIntake(recruiter.id, "Open to 45", { track: "SPECIALIST", ageMax: 45, minCgpa: 2.75, closesAt: "2099-06-30T23:59" });
    await publishedIntake(recruiter.id, "Opens later", { opensAt: "2098-01-01T00:00", closesAt: "2098-02-01T23:59" });
    await publishedIntake(recruiter.id, "Closed", { opensAt: "2020-01-01T00:00", closesAt: "2020-02-01T23:59" });
    signInAs(recruiter.id);
    await createIntake(intakeInput({ title: "Draft" }), { acknowledgeOverlap: true });

    signInAs(null);
    const open = await listOpenIntakeCriteria();
    expect(open.map((intake) => intake.title)).toEqual(["Open to 45"]);
    expect(open[0]).toMatchObject({ branch: "ARMY", track: "SPECIALIST", ageMax: 45, minCgpa: 2.75, closesAt: "2099-06-30T23:59" });
    expect(Object.keys(open[0]).sort()).toEqual(["ageMax", "ageMin", "branch", "closesAt", "code", "minCgpa", "minEducation", "title", "track"]);
  });
});

describe("intake detail", () => {
  it("returns a published intake by code, with a five-stage schedule that starts as TBA, and hides drafts", async () => {
    const recruiter = await createRecruiter("ARMY");
    const published = await publishedIntake(recruiter.id, "Detail drive");
    signInAs(recruiter.id);
    const draft = await createIntake(intakeInput({ title: "Secret draft", track: "SPECIALIST" }));
    if (!draft.ok) throw new Error("create failed");

    const codeOf = async (id: string) => (await prisma.intake.findUniqueOrThrow({ where: { id } })).code;
    const detail = await getPublicIntakeDetail(await codeOf(published.intakeId));
    expect(detail).toMatchObject({ title: "Detail drive", branch: "ARMY", visibility: "OPEN" });
    expect(detail?.schedule.map((entry) => entry.stage)).toEqual(["VERIFICATION", "APTITUDE", "MEDICAL", "PHYSICAL", "INTERVIEW"]);
    expect(detail?.schedule.every((entry) => entry.date === null && entry.venue === null)).toBe(true);

    expect(await getPublicIntakeDetail(await codeOf(draft.intakeId))).toBeNull();
    expect(await getPublicIntakeDetail("not a code!")).toBeNull();
    expect(await getPublicIntakeDetail("INT-NOPE-2026-0001")).toBeNull();
  });

  it("lists the intakes the signed-in applicant has a live application to, and nothing for anyone else", async () => {
    const recruiter = await createRecruiter("ARMY");
    const a = await publishedIntake(recruiter.id, "Marked A");
    const b = await publishedIntake(recruiter.id, "Marked B", { track: "SPECIALIST" });
    const applicant = await createApplicant("a1");
    const other = await createApplicant("a2");
    const ids = [a.intakeId, b.intakeId];

    signInAs(applicant.id);
    expect(await listAppliedIntakeIds(ids)).toEqual(new Set());
    const applied = await applyConfirmed(a.intakeId);
    if (!applied.ok) throw new Error("apply failed");
    expect(await listAppliedIntakeIds(ids)).toEqual(new Set([a.intakeId]));
    expect(await listAppliedIntakeIds([])).toEqual(new Set());

    // Another applicant, staff and visitors never see someone else's applications
    signInAs(other.id);
    expect(await listAppliedIntakeIds(ids)).toEqual(new Set());
    signInAs(recruiter.id);
    expect(await listAppliedIntakeIds(ids)).toEqual(new Set());
    signInAs(null);
    expect(await listAppliedIntakeIds(ids)).toEqual(new Set());

    // A withdrawn application is no longer marked
    signInAs(applicant.id);
    await withdrawConfirmed(applied.applicationId);
    expect(await listAppliedIntakeIds(ids)).toEqual(new Set());
  });

  it("tells the apply panel who is looking and whether they already applied", async () => {
    const recruiter = await createRecruiter("ARMY");
    const intake = await publishedIntake(recruiter.id, "Panel drive");
    const applicant = await createApplicant("a1");

    signInAs(null);
    expect(await getApplyPanelState(intake.intakeId)).toEqual({ kind: "visitor" });
    signInAs(recruiter.id);
    expect(await getApplyPanelState(intake.intakeId)).toEqual({ kind: "staff" });
    signInAs(applicant.id);
    expect(await getApplyPanelState(intake.intakeId)).toEqual({ kind: "applicant", hasProfile: true, alreadyApplied: false, withdrew: false, activeCount: 0 });
    await applyConfirmed(intake.intakeId);
    expect(await getApplyPanelState(intake.intakeId)).toEqual({ kind: "applicant", hasProfile: true, alreadyApplied: true, withdrew: false, activeCount: 1 });
    const mine = await prisma.application.findFirstOrThrow({ where: { intakeId: intake.intakeId } });
    await withdrawConfirmed(mine.id);
    expect(await getApplyPanelState(intake.intakeId)).toEqual({ kind: "applicant", hasProfile: true, alreadyApplied: false, withdrew: true, activeCount: 0 });
  });
});

describe("public intake page", () => {
  it.each(["ARMY", "NAVY", "AIR_FORCE"] as const)("opens by code for %s", async (branch) => {
    const recruiter = await createRecruiter(branch);
    const intake = await publishedIntake(recruiter.id, "Public drive");
    signInAs(null);
    expect(await getPublicIntakeDetail(intake.code)).toMatchObject({ id: intake.intakeId, branch });
    expect(await getPublicIntakeDetail("INT ARMY' OR 1=1")).toBeNull();
  });
});

describe("recruiter intake detail", () => {
  it("returns the full intake to a recruiter of its branch only", async () => {
    const army = await createRecruiter("ARMY");
    const navy = await createRecruiter("NAVY");
    const intake = await publishedIntake(army.id, "Scoped drive");

    signInAs(army.id);
    expect(await getBranchIntake(intake.intakeId)).toMatchObject({
      status: "PUBLISHED",
      applicationCount: 0,
      verificationFinalized: false,
      input: { title: "Scoped drive", quota: 10 },
    });

    signInAs(navy.id);
    expect(await getBranchIntake(intake.intakeId)).toBeNull();

    signInAs(null);
    await expect(getBranchIntake(intake.intakeId)).rejects.toThrow();
  });
});

describe("applying", () => {
  it("creates an application with a Verification result and a system code", async () => {
    const recruiter = await createRecruiter("ARMY");
    const intake = await publishedIntake(recruiter.id, "Apply drive");
    const applicant = await createApplicant("a1");
    signInAs(applicant.id);
    const result = await applyConfirmed(intake.intakeId);
    expect(result).toMatchObject({ ok: true });
    if (!result.ok) return;
    expect(result.code).toMatch(/^APP-ARMY-\d{4}-0001$/);
    const application = await prisma.application.findUniqueOrThrow({
      where: { id: result.applicationId },
      include: { results: true },
    });
    expect(application.currentStage).toBe("VERIFICATION");
    expect(application.results).toMatchObject([{ stage: "VERIFICATION", outcome: "PENDING" }]);
  });

  it("rejects a duplicate application and double submit", async () => {
    const recruiter = await createRecruiter("ARMY");
    const intake = await publishedIntake(recruiter.id, "Dup drive");
    const applicant = await createApplicant("a1");
    signInAs(applicant.id);
    const results = await Promise.all([applyConfirmed(intake.intakeId), applyConfirmed(intake.intakeId)]);
    expect(results.filter((result) => result.ok)).toHaveLength(1);
    expect(results.find((result) => !result.ok)).toMatchObject({ error: "already_applied" });
  });

  it("enforces the cap of 2 active applications even under concurrent submits", async () => {
    const recruiter = await createRecruiter("ARMY");
    const a = await publishedIntake(recruiter.id, "Drive A");
    const b = await publishedIntake(recruiter.id, "Drive B", { track: "SPECIALIST" });
    const c = await publishedIntake(recruiter.id, "Drive C", { track: "ENLISTMENT", minEducation: "SPM", minCgpa: null });
    const applicant = await createApplicant("a1");
    signInAs(applicant.id);
    const results = await Promise.all([a, b, c].map((intake) => applyConfirmed(intake.intakeId)));
    expect(results.filter((result) => result.ok)).toHaveLength(2);
    expect(results.find((result) => !result.ok)).toMatchObject({ error: "cap_reached" });

    // The apply panel reports the full limit, and withdrawing frees a place
    expect(await getApplyPanelState(c.intakeId)).toMatchObject({ activeCount: 2 });
    expect(await getMyActiveApplicationCount()).toBe(2);
    const mine = await prisma.application.findFirstOrThrow({ orderBy: { appliedAt: "asc" } });
    await withdrawConfirmed(mine.id);
    expect(await getMyActiveApplicationCount()).toBe(1);
  });

  it("lets an applicant apply again after withdrawing, while the intake is open", async () => {
    const recruiter = await createRecruiter("ARMY");
    const intake = await publishedIntake(recruiter.id, "Reapply drive");
    const applicant = await createApplicant("a1");
    signInAs(applicant.id);

    const first = await applyConfirmed(intake.intakeId);
    if (!first.ok) throw new Error("first apply failed");
    // A live application still blocks a second one
    expect(await applyConfirmed(intake.intakeId)).toMatchObject({ error: "already_applied" });

    expect(await withdrawConfirmed(first.applicationId)).toEqual({ ok: true });
    const second = await applyConfirmed(intake.intakeId);
    expect(second).toMatchObject({ ok: true });
    if (!second.ok) return;
    expect(second.applicationId).not.toBe(first.applicationId);
    expect(second.code).not.toBe(first.code);

    const all = await prisma.application.findMany({ where: { intakeId: intake.intakeId }, orderBy: { orderNo: "asc" } });
    expect(all.map((row) => row.status)).toEqual(["WITHDRAWN", "IN_PROGRESS"]);
    // The new application joins the end of the queue, so it can never jump ahead of anyone on the tie-break
    expect(all[1].orderNo).toBeGreaterThan(all[0].orderNo);

    // Withdrawing a second time and applying a third time works the same way
    expect(await withdrawConfirmed(second.applicationId)).toEqual({ ok: true });
    expect(await applyConfirmed(intake.intakeId)).toMatchObject({ ok: true });
  });

  it("does not let a withdrawn applicant re-apply once the intake has closed", async () => {
    const recruiter = await createRecruiter("ARMY");
    const intake = await publishedIntake(recruiter.id, "Closing drive");
    const applicant = await createApplicant("a1");
    signInAs(applicant.id);
    const first = await applyConfirmed(intake.intakeId);
    if (!first.ok) throw new Error("first apply failed");
    expect(await withdrawConfirmed(first.applicationId)).toEqual({ ok: true });

    // The close time passes (set directly: an applied-to intake's dates are edited through the recruiter screens)
    await prisma.intake.update({ where: { id: intake.intakeId }, data: { closesAt: new Date("2000-01-01T00:00:00Z") } });
    expect(await applyConfirmed(intake.intakeId)).toMatchObject({ ok: false, error: "not_open" });
  });

  it("keeps the database to one live application per applicant and intake", async () => {
    const recruiter = await createRecruiter("ARMY");
    const intake = await publishedIntake(recruiter.id, "Index drive");
    const applicant = await createApplicant("a1");
    signInAs(applicant.id);
    const first = await applyConfirmed(intake.intakeId);
    if (!first.ok) throw new Error("first apply failed");

    const snapshot = {
      applicantId: applicant.profile!.id,
      intakeId: intake.intakeId,
      educationAtApply: "DEGREE",
      fullNameAtApply: "Test Applicant",
      icNumberAtApply: "000101010001",
      dateOfBirthAtApply: new Date("2000-01-01T00:00:00Z"),
      genderAtApply: "MALE",
      citizenMalaysianAtApply: true,
    } as const;
    const duplicate = prisma.application.create({ data: { ...snapshot, code: "APP-TEST-0001" } });
    await expect(duplicate).rejects.toThrow();
    // A withdrawn row alongside a live one is allowed
    await prisma.application.update({ where: { id: first.applicationId }, data: { status: "WITHDRAWN" } });
    await expect(
      prisma.application.create({ data: { ...snapshot, code: "APP-TEST-0002" } }),
    ).resolves.toBeTruthy();
  });

  it("frees a slot when an application is withdrawn", async () => {
    const recruiter = await createRecruiter("ARMY");
    const a = await publishedIntake(recruiter.id, "Drive A");
    const b = await publishedIntake(recruiter.id, "Drive B", { track: "SPECIALIST" });
    const c = await publishedIntake(recruiter.id, "Drive C", { track: "ENLISTMENT", minEducation: "SPM", minCgpa: null });
    const applicant = await createApplicant("a1");
    signInAs(applicant.id);
    const first = await applyConfirmed(a.intakeId);
    await applyConfirmed(b.intakeId);
    expect(await applyConfirmed(c.intakeId)).toMatchObject({ error: "cap_reached" });
    if (!first.ok) throw new Error("setup failed");
    expect(await withdrawConfirmed(first.applicationId)).toEqual({ ok: true });
    expect(await applyConfirmed(c.intakeId)).toMatchObject({ ok: true });
  });

  it("rechecks eligibility on the server", async () => {
    const recruiter = await createRecruiter("ARMY");
    const intake = await publishedIntake(recruiter.id, "Strict drive");
    const lowCgpa = await createApplicant("low", { cgpa: "2.00" });
    signInAs(lowCgpa.id);
    expect(await applyConfirmed(intake.intakeId)).toEqual({ ok: false, error: "not_eligible", failures: ["CGPA"] });
    const tooOld = await createApplicant("old", { dateOfBirth: "1970-01-01" });
    signInAs(tooOld.id);
    expect(await applyConfirmed(intake.intakeId)).toEqual({ ok: false, error: "not_eligible", failures: ["TOO_OLD"] });
  });

  it("refuses closed, upcoming and draft intakes", async () => {
    const recruiter = await createRecruiter("ARMY");
    const closed = await publishedIntake(recruiter.id, "Closed", { opensAt: "2000-01-01T00:00", closesAt: "2000-02-01T23:59" });
    const upcoming = await publishedIntake(recruiter.id, "Upcoming", {
      opensAt: "2098-01-01T00:00",
      closesAt: "2098-02-01T23:59",
      track: "SPECIALIST",
    });
    signInAs(recruiter.id);
    const draft = await createIntake(
      intakeInput({ title: "Draft", track: "ENLISTMENT", minEducation: "SPM", minCgpa: null }),
    );
    if (!draft.ok) throw new Error("setup failed");
    const applicant = await createApplicant("a1");
    signInAs(applicant.id);
    expect(await applyConfirmed(closed.intakeId)).toEqual({ ok: false, error: "not_open" });
    expect(await applyConfirmed(upcoming.intakeId)).toEqual({ ok: false, error: "not_open" });
    expect(await applyConfirmed(draft.intakeId)).toEqual({ ok: false, error: "not_found" });
  });

  it("needs a profile, and recruiters cannot apply", async () => {
    const recruiter = await createRecruiter("ARMY");
    const intake = await publishedIntake(recruiter.id, "Any drive");
    signInAs(recruiter.id);
    expect(await applyConfirmed(intake.intakeId)).toEqual({ ok: false, error: "forbidden" });
    const bare = await prisma.user.create({
      data: { email: "bare@test.local", passwordHash: "x", role: "applicant" },
    });
    signInAs(bare.id);
    expect(await applyConfirmed(intake.intakeId)).toEqual({ ok: false, error: "profile_required" });
  });

  it("only lets the owner withdraw, and not from the interview stage", async () => {
    const recruiter = await createRecruiter("ARMY");
    const intake = await publishedIntake(recruiter.id, "Withdraw drive");
    const owner = await createApplicant("owner");
    const other = await createApplicant("other");
    signInAs(owner.id);
    const applied = await applyConfirmed(intake.intakeId);
    if (!applied.ok) throw new Error("setup failed");

    signInAs(other.id);
    expect(await withdrawConfirmed(applied.applicationId)).toEqual({ ok: false, error: "not_found" });

    await prisma.application.update({ where: { id: applied.applicationId }, data: { currentStage: "INTERVIEW" } });
    signInAs(owner.id);
    expect(await withdrawConfirmed(applied.applicationId)).toEqual({ ok: false, error: "not_allowed" });
  });

  it("takes effect immediately when an account is deactivated", async () => {
    const recruiter = await createRecruiter("ARMY");
    const intake = await publishedIntake(recruiter.id, "Deactivation drive");
    const applicant = await createApplicant("a1");
    signInAs(applicant.id);
    await prisma.user.update({ where: { id: applicant.id }, data: { active: false } });
    expect(await applyConfirmed(intake.intakeId)).toEqual({ ok: false, error: "forbidden" });
  });
});

describe("typed confirmation", () => {
  it("refuses to apply or withdraw unless the intake's own code was typed", async () => {
    const recruiter = await createRecruiter("ARMY");
    const intake = await publishedIntake(recruiter.id, "Confirm drive");
    const other = await publishedIntake(recruiter.id, "Other drive");
    const applicant = await createApplicant("confirmer");
    signInAs(applicant.id);

    expect(await applyToIntake(intake.intakeId, {}, undefined)).toEqual({ ok: false, error: "not_confirmed" });
    expect(await applyToIntake(intake.intakeId, {}, other.code)).toEqual({ ok: false, error: "not_confirmed" });
    expect(await prisma.application.count()).toBe(0);

    const applied = await applyToIntake(intake.intakeId, {}, ` ${intake.code.toLowerCase()} `);
    expect(applied).toMatchObject({ ok: true });
    if (!applied.ok) return;

    expect(await withdrawApplication(applied.applicationId, "")).toEqual({ ok: false, error: "not_confirmed" });
    expect(await withdrawApplication(applied.applicationId, other.code)).toEqual({ ok: false, error: "not_confirmed" });
    expect((await prisma.application.findUniqueOrThrow({ where: { id: applied.applicationId } })).status).toBe("IN_PROGRESS");
    expect(await withdrawApplication(applied.applicationId, intake.code)).toEqual({ ok: true });
  });
});

describe("the application's copy of the profile", () => {
  it("keeps what was submitted when the applicant later edits their profile", async () => {
    const recruiter = await createRecruiter("ARMY");
    const intake = await publishedIntake(recruiter.id, "Snapshot drive");
    const applicant = await createApplicant("snap", { gender: "FEMALE" });
    signInAs(applicant.id);
    const applied = await applyConfirmed(intake.intakeId);
    if (!applied.ok) throw new Error("apply failed");

    // The applicant changes everything afterwards; the profile is theirs to edit
    expect(
      await saveApplicantProfile({
        fullName: "Renamed Applicant",
        icNumber: "990101-14-5555",
        dateOfBirth: "1999-01-01",
        gender: "MALE",
        citizenMalaysian: true,
        education: "DIPLOMA",
        cgpa: null,
        phone: null,
        address: null,
      }),
    ).toEqual({ ok: true });

    // The recruiter of the branch reads the submitted copy, IC number included
    signInAs(recruiter.id);
    expect(await getSubmittedApplicantDetails(intake.intakeId, applied.applicationId)).toEqual({
      fullName: "Applicant snap",
      email: "snap@test.local",
      icNumber: applicant.profile!.icNumber,
      dateOfBirth: "2003-06-15",
      gender: "FEMALE",
      citizenMalaysian: true,
      education: "DEGREE",
      cgpa: 3.2,
    });
    expect((await getApplicantSummary(intake.intakeId, applied.applicationId))?.applicantName).toBe("Applicant snap");

    // Another branch's recruiter gets nothing
    const navy = await createRecruiter("NAVY");
    signInAs(navy.id);
    expect(await getSubmittedApplicantDetails(intake.intakeId, applied.applicationId)).toBeNull();
  });

  it("cannot be changed in the database once stored", async () => {
    const recruiter = await createRecruiter("ARMY");
    const intake = await publishedIntake(recruiter.id, "Locked snapshot drive");
    const applicant = await createApplicant("locked");
    signInAs(applicant.id);
    const applied = await applyConfirmed(intake.intakeId);
    if (!applied.ok) throw new Error("apply failed");

    await expect(
      prisma.application.update({ where: { id: applied.applicationId }, data: { icNumberAtApply: "000000000000" } }),
    ).rejects.toThrow();
    await expect(
      prisma.application.update({ where: { id: applied.applicationId }, data: { genderAtApply: "FEMALE" } }),
    ).rejects.toThrow();
    // Everything else on the application still moves as before
    await expect(
      prisma.application.update({ where: { id: applied.applicationId }, data: { status: "WITHDRAWN" } }),
    ).resolves.toBeTruthy();
  });
});

describe("stored intake times", () => {
  it("stores the open and close times as the true instants, whatever the database's own time zone", async () => {
    const recruiter = await createRecruiter("ARMY", "times");
    signInAs(recruiter.id);
    const created = await createIntake(
      intakeInput({ title: "Midnight drive", opensAt: "2027-01-01T00:00", closesAt: "2027-01-31T23:59" }),
      { acknowledgeOverlap: true },
    );
    if (!created.ok) throw new Error(`create failed: ${created.error}`);
    // Read in UTC on the database side, so the check does not depend on how the app's connection reads it back
    const [stored] = await prisma.$queryRaw<{ opens: string; closes: string }[]>`
      SELECT to_char("opensAt" AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI') AS opens,
             to_char("closesAt" AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI') AS closes
      FROM "Intake" WHERE id = ${created.intakeId}`;
    // 00:00 on 1 January 2027 in Malaysia is 16:00 on 31 December 2026 in UTC
    expect(stored).toEqual({ opens: "2026-12-31T16:00", closes: "2027-01-31T15:59" });
  });
});
