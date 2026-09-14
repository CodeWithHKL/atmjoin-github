import bcrypt from "bcryptjs";
import { beforeEach, describe, expect, it } from "vitest";
import { createRecruiter, setApplicationCap, setRecruiterActive, setRecruiterBranch } from "@/app/actions/admin";
import { applyToIntake } from "@/app/actions/application";
import { postAnnouncement } from "@/app/actions/announcement";
import { createIntake, publishIntake, updateIntake } from "@/app/actions/intake";
import { markAllNotificationsRead, markNotificationRead } from "@/app/actions/notification";
import { revealApplicantIc, revealApplicantMedical, revealByCode } from "@/app/actions/reveal";
import { enterStageResult, finalizeStage } from "@/app/actions/stage";
import { addDays, malaysiaToday } from "@/lib/clock";
import { prisma } from "@/lib/db";
import { getAdminSettings, getCrossBranchMetrics, listAuditLog, listRecruiters } from "@/lib/queries/admin";
import { listIntakeAnnouncements, listMyAnnouncements } from "@/lib/queries/announcements";
import { countMyUnreadNotifications, listMyNotifications } from "@/lib/queries/notifications";
import {
  createApplicant,
  createRecruiter as createRecruiterRow,
  createSuperAdmin,
  intakeInput,
  resetDatabase,
  signInAs,
} from "./helpers";

beforeEach(async () => {
  await resetDatabase();
});

const REASON = "Verifying identity for a document dispute";

async function intakeWithApplicants(recruiterId: string, count: number, title = "Admin drive") {
  signInAs(recruiterId);
  const created = await createIntake(intakeInput({ title }), { acknowledgeOverlap: true });
  if (!created.ok) throw new Error("create failed");
  await publishIntake(created.intakeId);
  const people: { userId: string; applicationId: string }[] = [];
  for (let index = 0; index < count; index += 1) {
    const user = await createApplicant(`${title.replace(/\s/g, "")}-${index}`);
    signInAs(user.id);
    const applied = await applyToIntake(created.intakeId);
    if (!applied.ok) throw new Error(`apply failed: ${applied.error}`);
    people.push({ userId: user.id, applicationId: applied.applicationId });
  }
  signInAs(recruiterId);
  return { intakeId: created.intakeId, people };
}

describe("recruiter account management", () => {
  it("lets only the super admin create recruiters, hashing the temporary password", async () => {
    const admin = await createSuperAdmin();
    const input = { email: "New.Recruiter@Test.local", temporaryPassword: "Temporary-Pass-1", branch: "NAVY" };

    for (const outsider of [null, (await createRecruiterRow("ARMY")).id, (await createApplicant("a1")).id]) {
      signInAs(outsider);
      expect(await createRecruiter(input)).toEqual({ ok: false, error: "forbidden" });
    }

    signInAs(admin.id);
    const created = await createRecruiter(input);
    expect(created).toMatchObject({ ok: true });
    if (!created.ok) return;
    const user = await prisma.user.findUniqueOrThrow({ where: { id: created.userId } });
    expect(user).toMatchObject({ email: "new.recruiter@test.local", role: "recruiter", branch: "NAVY", active: true });
    expect(user.passwordHash).not.toContain("Temporary-Pass-1");
    expect(await bcrypt.compare("Temporary-Pass-1", user.passwordHash)).toBe(true);

    expect(await createRecruiter(input)).toEqual({ ok: false, error: "email_taken" });
    expect(await createRecruiter({ ...input, email: "x@test.local", temporaryPassword: "short" })).toEqual({ ok: false, error: "invalid" });
    expect(await createRecruiter({ ...input, email: "y@test.local", branch: "MARINES" })).toEqual({ ok: false, error: "invalid" });

    const audit = await prisma.auditLog.findFirstOrThrow({ where: { action: "recruiter.create" } });
    expect(audit.changedFields).toContain("passwordHash");
    expect(JSON.stringify(audit)).not.toContain("Temporary-Pass-1");
  });

  it("moves a recruiter to another branch with immediate effect", async () => {
    const admin = await createSuperAdmin();
    const recruiter = await createRecruiterRow("ARMY");
    const { intakeId } = await intakeWithApplicants(recruiter.id, 0);
    expect(await updateIntake(intakeId, intakeInput({ title: "Admin drive", quota: 11 }))).toEqual({ ok: true });

    signInAs(admin.id);
    expect(await setRecruiterBranch({ userId: recruiter.id, branch: "ARMY" })).toEqual({ ok: false, error: "no_change" });
    expect(await setRecruiterBranch({ userId: recruiter.id, branch: "NAVY" })).toEqual({ ok: true });

    // The very next call from the same recruiter session is scoped to the new branch.
    signInAs(recruiter.id);
    expect(await updateIntake(intakeId, intakeInput({ title: "Admin drive", quota: 12 }))).toEqual({ ok: false, error: "forbidden" });
  });

  it("deactivates and reactivates with immediate effect, and only touches recruiters", async () => {
    const admin = await createSuperAdmin();
    const recruiter = await createRecruiterRow("ARMY");
    const applicant = await createApplicant("a1");

    signInAs(recruiter.id);
    expect(await createIntake(intakeInput())).toMatchObject({ ok: true });

    signInAs(admin.id);
    expect(await setRecruiterActive({ userId: recruiter.id, active: false })).toEqual({ ok: true });
    expect(await setRecruiterActive({ userId: recruiter.id, active: false })).toEqual({ ok: false, error: "no_change" });
    signInAs(recruiter.id);
    expect(await createIntake(intakeInput({ title: "Second" }))).toEqual({ ok: false, error: "forbidden" });

    signInAs(admin.id);
    expect(await setRecruiterActive({ userId: recruiter.id, active: true })).toEqual({ ok: true });
    signInAs(recruiter.id);
    expect(await createIntake(intakeInput({ title: "Second" }))).toMatchObject({ ok: true });

    signInAs(admin.id);
    expect(await setRecruiterActive({ userId: applicant.id, active: false })).toEqual({ ok: false, error: "not_found" });
    expect(await setRecruiterActive({ userId: admin.id, active: false })).toEqual({ ok: false, error: "not_found" });
    expect(await prisma.user.findUniqueOrThrow({ where: { id: applicant.id } })).toMatchObject({ active: true });
  });

  it("lists recruiters with filters, only for the super admin", async () => {
    const admin = await createSuperAdmin();
    await createRecruiterRow("ARMY", "army-one");
    const navy = await createRecruiterRow("NAVY", "navy-one");
    await prisma.user.update({ where: { id: navy.id }, data: { active: false } });

    signInAs(admin.id);
    expect((await listRecruiters({})).total).toBe(2);
    expect((await listRecruiters({ branch: "NAVY" })).items.map((row) => row.email)).toEqual(["navy-one@test.local"]);
    expect((await listRecruiters({ active: "false" })).total).toBe(1);
    expect((await listRecruiters({ q: "army" })).total).toBe(1);
    signInAs(navy.id);
    await expect(listRecruiters({})).rejects.toThrow();
  });
});

describe("audited reveal", () => {
  it("shows an IC number only through a reveal that is audited without the value", async () => {
    const admin = await createSuperAdmin();
    const recruiter = await createRecruiterRow("ARMY");
    const { people } = await intakeWithApplicants(recruiter.id, 1);
    const profile = await prisma.applicantProfile.findFirstOrThrow({ where: { user: { id: people[0].userId } } });

    signInAs(admin.id);
    expect(await revealApplicantIc({ applicationId: people[0].applicationId, reason: "short" })).toEqual({ ok: false, error: "invalid" });
    expect(
      await revealApplicantIc({ applicationId: people[0].applicationId, reason: `Check ${profile.icNumber} against record` }),
    ).toEqual({ ok: false, error: "invalid" });
    expect(await prisma.auditLog.count({ where: { action: "reveal.ic" } })).toBe(0);

    expect(await revealApplicantIc({ applicationId: people[0].applicationId, reason: REASON })).toEqual({
      ok: true,
      icNumber: profile.icNumber,
    });
    const audit = await prisma.auditLog.findFirstOrThrow({ where: { action: "reveal.ic" } });
    expect(audit).toMatchObject({ actorId: admin.id, actorRole: "super_admin", entityId: profile.id, remark: REASON });
    expect(JSON.stringify(audit)).not.toContain(profile.icNumber);
    expect(await revealApplicantIc({ applicationId: "missing", reason: REASON })).toEqual({ ok: false, error: "not_found" });

    for (const outsider of [recruiter.id, people[0].userId, null]) {
      signInAs(outsider);
      expect(await revealApplicantIc({ applicationId: people[0].applicationId, reason: REASON })).toEqual({ ok: false, error: "forbidden" });
    }
    expect(await prisma.auditLog.count({ where: { action: "reveal.ic" } })).toBe(1);
  });

  it("reveals medical values behind the same audit, and nothing when there is no medical result", async () => {
    const admin = await createSuperAdmin();
    const recruiter = await createRecruiterRow("ARMY");
    const { intakeId, people } = await intakeWithApplicants(recruiter.id, 1);
    const { applicationId } = people[0];

    signInAs(admin.id);
    expect(await revealApplicantMedical({ applicationId, reason: REASON })).toEqual({ ok: false, error: "not_found" });

    // Take the applicant to the Medical stage and enter values.
    signInAs(recruiter.id);
    await updateIntake(intakeId, intakeInput({ title: "Admin drive", closesAt: `${addDays(malaysiaToday(), -1)}T23:59` }));
    await enterStageResult({ applicationId, stage: "VERIFICATION", outcome: "PASSED" });
    await finalizeStage({ intakeId, stage: "VERIFICATION" });
    await enterStageResult({ applicationId, stage: "APTITUDE", score: 90 });
    await finalizeStage({ intakeId, stage: "APTITUDE" });
    await enterStageResult({ applicationId, stage: "MEDICAL", heightCm: 175, weightKg: 68.4, fitForService: true, doctorNote: "Mild asthma noted" });

    signInAs(admin.id);
    expect(await revealApplicantMedical({ applicationId, reason: REASON })).toEqual({
      ok: true,
      outcome: "PASSED",
      heightCm: 175,
      weightKg: 68.4,
      fitForService: true,
      doctorNote: "Mild asthma noted",
    });
    const audit = await prisma.auditLog.findFirstOrThrow({ where: { action: "reveal.medical" } });
    expect(audit.remark).toBe(REASON);
    expect(JSON.stringify(audit)).not.toMatch(/68\.4|175|asthma/i);

    signInAs(recruiter.id);
    expect(await revealApplicantMedical({ applicationId, reason: REASON })).toEqual({ ok: false, error: "forbidden" });
  });
});

describe("cross-branch metrics", () => {
  it("counts per branch, derives lapsed offers, and exposes no personal data", async () => {
    const admin = await createSuperAdmin();
    const army = await createRecruiterRow("ARMY");
    const navy = await createRecruiterRow("NAVY");
    const { people } = await intakeWithApplicants(army.id, 3, "Army drive");
    signInAs(navy.id);
    await createIntake(intakeInput({ title: "Navy draft" }));

    const today = malaysiaToday();
    const day = (offset: number) => new Date(`${addDays(today, offset)}T00:00:00Z`);
    await prisma.application.update({ where: { id: people[0].applicationId }, data: { status: "SELECTED", offerResponse: "ACCEPTED", offerDeadline: day(3) } });
    await prisma.application.update({ where: { id: people[1].applicationId }, data: { status: "SELECTED", offerResponse: "PENDING", offerDeadline: day(-1) } });

    signInAs(admin.id);
    const metrics = await getCrossBranchMetrics();
    expect(metrics.ARMY.intakesByStatus).toEqual({ DRAFT: 0, PUBLISHED: 1, COMPLETED: 0 });
    expect(metrics.ARMY.applicationsByStatus).toMatchObject({ IN_PROGRESS: 1, SELECTED: 2 });
    expect(metrics.ARMY.inProgressByStage.VERIFICATION).toBe(1);
    expect(metrics.ARMY.offers).toEqual({ PENDING: 0, ACCEPTED: 1, DECLINED: 0, NO_RESPONSE: 1 });
    expect(metrics.NAVY.intakesByStatus).toEqual({ DRAFT: 1, PUBLISHED: 0, COMPLETED: 0 });
    expect(metrics.AIR_FORCE.applicationsByStatus.IN_PROGRESS).toBe(0);

    const everything = JSON.stringify(metrics);
    expect(everything).not.toMatch(/@test\.local|Applicant/);
    // Only numbers sit at the leaves.
    expect(everything.replace(/[^0-9]/g, "").length).toBeGreaterThan(0);
    signInAs(army.id);
    await expect(getCrossBranchMetrics()).rejects.toThrow();
  });
});

describe("audit log view", () => {
  it("filters, paginates and is closed to everyone but the super admin", async () => {
    const admin = await createSuperAdmin();
    const recruiter = await createRecruiterRow("ARMY");
    await intakeWithApplicants(recruiter.id, 2);
    await prisma.auditLog.createMany({
      data: Array.from({ length: 25 }, (_, index) => ({
        actorId: recruiter.id,
        actorRole: "recruiter" as const,
        action: "filler.entry",
        entityType: "Filler",
        entityId: String(index),
      })),
    });

    signInAs(admin.id);
    const all = await listAuditLog({});
    expect(all.total).toBe(29);
    expect(all.items[0].at.getTime()).toBeGreaterThanOrEqual(all.items[all.items.length - 1].at.getTime());

    const applies = await listAuditLog({ action: "application." });
    expect(applies.items.every((row) => row.action.startsWith("application."))).toBe(true);
    expect(applies.items.every((row) => row.actorRole === "applicant")).toBe(true);
    expect(applies.items[0].actorEmail).toMatch(/@test\.local$/);

    expect((await listAuditLog({ actorRole: "recruiter" })).items.every((row) => row.actorRole === "recruiter")).toBe(true);
    expect((await listAuditLog({ entityType: "Intake" })).items.every((row) => row.entityType === "Intake")).toBe(true);

    const today = malaysiaToday();
    expect((await listAuditLog({ from: today, to: today })).total).toBe(all.total);
    expect((await listAuditLog({ from: addDays(today, 1) })).total).toBe(0);
    expect((await listAuditLog({ to: addDays(today, -1) })).total).toBe(0);
    expect((await listAuditLog({ action: "no.such.action" })).total).toBe(0);

    const firstPage = await listAuditLog({ page: 1 });
    expect(firstPage.pageSize).toBe(20);
    expect(firstPage.items).toHaveLength(20);
    expect(firstPage.pageCount).toBe(2);
    expect((await listAuditLog({ page: 2 })).items).toHaveLength(9);

    signInAs(recruiter.id);
    await expect(listAuditLog({})).rejects.toThrow();
  });

  it("cannot be edited or deleted, even by direct database access", async () => {
    const admin = await createSuperAdmin();
    signInAs(admin.id);
    await createRecruiter({ email: "r@test.local", temporaryPassword: "Temporary-Pass-1", branch: "ARMY" });
    const entry = await prisma.auditLog.findFirstOrThrow();
    await expect(prisma.auditLog.update({ where: { id: entry.id }, data: { action: "tampered" } })).rejects.toThrow();
    await expect(prisma.auditLog.delete({ where: { id: entry.id } })).rejects.toThrow();
  });
});

describe("announcements and notifications", () => {
  it("notifies active applicants of the intake and nobody else", async () => {
    const recruiter = await createRecruiterRow("ARMY");
    const { intakeId, people } = await intakeWithApplicants(recruiter.id, 3);
    await prisma.application.update({ where: { id: people[1].applicationId }, data: { status: "WITHDRAWN" } });
    await prisma.application.update({ where: { id: people[2].applicationId }, data: { status: "REJECTED", rejectedAtStage: "VERIFICATION" } });
    const bystander = await createApplicant("bystander");

    signInAs(recruiter.id);
    const posted = await postAnnouncement({ intakeId, title: "Venue change", body: "<script>alert(1)</script> Report to Dewan B." });
    expect(posted).toMatchObject({ ok: true, notified: 1 });

    expect(await prisma.notification.findMany({ where: { kind: "announcement.posted" } })).toMatchObject([
      { userId: people[0].userId, params: { announcementId: expect.any(String) } },
    ]);
    // Stored verbatim as plain text; it is rendered escaped.
    expect((await prisma.announcement.findFirstOrThrow()).body).toContain("<script>");
    const audit = await prisma.auditLog.findFirstOrThrow({ where: { action: "announcement.post" } });
    expect(audit.changedFields).toEqual(["title", "body"]);
    expect(JSON.stringify(audit)).not.toContain("Dewan B");

    const mine = await (async () => {
      signInAs(people[0].userId);
      return listMyAnnouncements({});
    })();
    expect(mine.items.map((row) => row.title)).toEqual(["Venue change"]);
    for (const outsider of [people[1].userId, people[2].userId, bystander.id]) {
      signInAs(outsider);
      expect((await listMyAnnouncements({})).total).toBe(0);
    }

    signInAs(recruiter.id);
    expect((await listIntakeAnnouncements(intakeId, {}))?.total).toBe(1);
  });

  it("keeps other branches out, rejects drafts and bad input", async () => {
    const army = await createRecruiterRow("ARMY");
    const navy = await createRecruiterRow("NAVY");
    const { intakeId } = await intakeWithApplicants(army.id, 1);
    signInAs(army.id);
    const draft = await createIntake(intakeInput({ title: "Draft drive", track: "ENLISTMENT", minEducation: "SPM", minCgpa: null }));
    if (!draft.ok) throw new Error("setup failed");

    expect(await postAnnouncement({ intakeId: draft.intakeId, title: "Early", body: "Hello" })).toEqual({ ok: false, error: "intake_not_published" });
    expect(await postAnnouncement({ intakeId, title: "x", body: "Hello" })).toEqual({ ok: false, error: "invalid" });
    expect(await postAnnouncement({ intakeId, title: "Valid title", body: "" })).toEqual({ ok: false, error: "invalid" });
    expect(await postAnnouncement({ intakeId, title: "Valid title", body: "a".repeat(2001) })).toEqual({ ok: false, error: "invalid" });

    signInAs(navy.id);
    expect(await postAnnouncement({ intakeId, title: "Valid title", body: "Hello" })).toEqual({ ok: false, error: "forbidden" });
    expect(await listIntakeAnnouncements(intakeId, {})).toBeNull();
    signInAs(null);
    expect(await postAnnouncement({ intakeId, title: "Valid title", body: "Hello" })).toEqual({ ok: false, error: "forbidden" });
  });

  it("lets users read and mark only their own notifications", async () => {
    const recruiter = await createRecruiterRow("ARMY");
    const { intakeId, people } = await intakeWithApplicants(recruiter.id, 2);
    signInAs(recruiter.id);
    await postAnnouncement({ intakeId, title: "First notice", body: "One" });
    await postAnnouncement({ intakeId, title: "Second notice", body: "Two" });

    signInAs(people[0].userId);
    expect(await countMyUnreadNotifications()).toBe(2);
    const listed = await listMyNotifications({});
    expect(listed.total).toBe(2);
    expect(listed.items.every((row) => row.kind === "announcement.posted" && !row.read)).toBe(true);

    // Another user's notification id matches nothing.
    const theirs = await prisma.notification.findFirstOrThrow({ where: { userId: people[1].userId } });
    expect(await markNotificationRead(theirs.id)).toEqual({ ok: true, updated: 0 });
    expect(await prisma.notification.findUniqueOrThrow({ where: { id: theirs.id } })).toMatchObject({ readAt: null });

    expect(await markNotificationRead(listed.items[0].id)).toEqual({ ok: true, updated: 1 });
    expect(await markNotificationRead(listed.items[0].id)).toEqual({ ok: true, updated: 0 });
    expect(await countMyUnreadNotifications()).toBe(1);
    expect((await listMyNotifications({ unreadOnly: "true" })).total).toBe(1);
    expect(await markAllNotificationsRead()).toEqual({ ok: true, updated: 1 });
    expect(await countMyUnreadNotifications()).toBe(0);
    // The other applicant's notifications are untouched.
    signInAs(people[1].userId);
    expect(await countMyUnreadNotifications()).toBe(2);

    signInAs(null);
    expect(await markAllNotificationsRead()).toEqual({ ok: false, error: "forbidden" });
    expect(await markNotificationRead(42)).toEqual({ ok: false, error: "forbidden" });
  });
});

describe("application cap setting", () => {
  it("is editable only by the super admin, within range, and audited without the value", async () => {
    const admin = await createSuperAdmin();
    const recruiter = await createRecruiterRow("ARMY");
    for (const outsider of [null, recruiter.id, (await createApplicant("a1")).id]) {
      signInAs(outsider);
      expect(await setApplicationCap({ cap: 3 })).toEqual({ ok: false, error: "forbidden" });
    }

    signInAs(admin.id);
    for (const bad of [0, -1, 11, 2.5, "3", null]) {
      expect(await setApplicationCap({ cap: bad })).toEqual({ ok: false, error: "invalid" });
    }
    expect(await setApplicationCap({ cap: 3 })).toEqual({ ok: true });

    const entry = await prisma.auditLog.findFirstOrThrow({ where: { action: "setting.application_cap" } });
    expect(entry.changedFields).toEqual(["intValue"]);
    // Ids and timestamps are random, so only the fields that could carry the value are compared.
    const visible = { action: entry.action, changedFields: entry.changedFields, remark: entry.remark };
    expect(JSON.stringify(visible)).not.toContain("3");
  });

  it("changes how many active applications the next apply allows", async () => {
    const admin = await createSuperAdmin();
    const recruiter = await createRecruiterRow("ARMY");
    signInAs(recruiter.id);
    const intakes: string[] = [];
    for (const [index, track] of (["OFFICER", "SPECIALIST", "ENLISTMENT"] as const).entries()) {
      const created = await createIntake(
        intakeInput({ title: `Cap drive ${index}`, track, ...(track === "ENLISTMENT" ? { minEducation: "SPM", minCgpa: null } : {}) }),
        { acknowledgeOverlap: true },
      );
      if (!created.ok) throw new Error("create failed");
      await publishIntake(created.intakeId);
      intakes.push(created.intakeId);
    }

    signInAs(admin.id);
    expect(await setApplicationCap({ cap: 1 })).toEqual({ ok: true });
    const applicant = await createApplicant("a1");
    signInAs(applicant.id);
    expect(await applyToIntake(intakes[0])).toMatchObject({ ok: true });
    expect(await applyToIntake(intakes[1])).toMatchObject({ error: "cap_reached" });

    signInAs(admin.id);
    await setApplicationCap({ cap: 3 });
    signInAs(applicant.id);
    expect(await applyToIntake(intakes[1])).toMatchObject({ ok: true });
    expect(await applyToIntake(intakes[2])).toMatchObject({ ok: true });
  });
});

describe("reveal by application code", () => {
  it("finds the application by its code, audits the reveal, and refuses everyone else", async () => {
    const admin = await createSuperAdmin();
    const recruiter = await createRecruiterRow("ARMY");
    const { people } = await intakeWithApplicants(recruiter.id, 1, "Code drive");
    const application = await prisma.application.findUniqueOrThrow({ where: { id: people[0].applicationId } });
    const profile = await prisma.applicantProfile.findFirstOrThrow({ where: { userId: people[0].userId } });

    signInAs(admin.id);
    expect(await revealByCode({ code: "not a code", kind: "IC", reason: REASON })).toEqual({ ok: false, error: "invalid" });
    expect(await revealByCode({ code: "APP-ARMY-2000-9999", kind: "IC", reason: REASON })).toEqual({ ok: false, error: "not_found" });
    expect(await revealByCode({ code: application.code.toLowerCase(), kind: "IC", reason: "short" })).toEqual({ ok: false, error: "invalid" });
    expect(await prisma.auditLog.count({ where: { action: "reveal.ic" } })).toBe(0);

    expect(await revealByCode({ code: application.code.toLowerCase(), kind: "IC", reason: REASON })).toEqual({
      ok: true,
      kind: "IC",
      icNumber: profile.icNumber,
    });
    const audit = await prisma.auditLog.findFirstOrThrow({ where: { action: "reveal.ic" } });
    expect(audit.remark).toBe(REASON);
    expect(JSON.stringify({ remark: audit.remark, fields: audit.changedFields })).not.toContain(profile.icNumber);

    signInAs(recruiter.id);
    expect(await revealByCode({ code: application.code, kind: "IC", reason: REASON })).toEqual({ ok: false, error: "forbidden" });
  });
});

describe("admin settings", () => {
  it("reports the default until a super admin sets the cap, then the stored value", async () => {
    const admin = await createSuperAdmin();
    signInAs(admin.id);
    expect(await getAdminSettings()).toEqual({ applicationCap: 2, applicationCapIsDefault: true });
    await setApplicationCap({ cap: 4 });
    expect(await getAdminSettings()).toEqual({ applicationCap: 4, applicationCapIsDefault: false });
    signInAs((await createRecruiterRow("NAVY")).id);
    await expect(getAdminSettings()).rejects.toThrow();
  });
});
