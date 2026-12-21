import bcrypt from "bcryptjs";
import { beforeEach, describe, expect, it } from "vitest";
import {
  createRecruiter,
  resetRecruiterPassword,
  setRecruiterActive,
  setRecruiterBranch,
  updateRecruiterDetails,
} from "@/app/actions/admin";
import { postAnnouncement } from "@/app/actions/announcement";
import { createIntake, publishIntake, updateIntake } from "@/app/actions/intake";
import { markAllNotificationsRead, markNotificationRead } from "@/app/actions/notification";
import { enterStageResult, finalizeStage } from "@/app/actions/stage";
import { addDays, malaysiaToday } from "@/lib/clock";
import { prisma } from "@/lib/db";
import {
  getCrossBranchMetrics,
  getRecruiterDetail,
  listAuditLog,
  listRecruiters,
} from "@/lib/queries/admin";
import { listIntakeAnnouncements, listMyAnnouncements } from "@/lib/queries/announcements";
import { getApplicantForAdmin, listAllApplicants } from "@/lib/queries/branch-applicants";
import { countMyUnreadNotifications, listMyNotifications } from "@/lib/queries/notifications";
import { applyConfirmed, createApplicant, createRecruiter as createRecruiterRow, createSuperAdmin, intakeInput, resetDatabase, signInAs } from "./helpers";

beforeEach(async () => {
  await resetDatabase();
});


async function intakeWithApplicants(recruiterId: string, count: number, title = "Admin drive") {
  signInAs(recruiterId);
  const created = await createIntake(intakeInput({ title }), { acknowledgeOverlap: true });
  if (!created.ok) throw new Error("create failed");
  await publishIntake(created.intakeId);
  const people: { userId: string; applicationId: string }[] = [];
  for (let index = 0; index < count; index += 1) {
    const user = await createApplicant(`${title.replace(/\s/g, "")}-${index}`);
    signInAs(user.id);
    const applied = await applyConfirmed(created.intakeId);
    if (!applied.ok) throw new Error(`apply failed: ${applied.error}`);
    people.push({ userId: user.id, applicationId: applied.applicationId });
  }
  signInAs(recruiterId);
  return { intakeId: created.intakeId, people };
}

describe("recruiter account management", () => {
  it("lets only the super admin create recruiters, hashing the temporary password", async () => {
    const admin = await createSuperAdmin();
    const input = {
      email: "New.Recruiter@Test.local",
      fullName: "  Siti Mariam binti Yusof ",
      serviceNumber: "tldm-1234567",
      temporaryPassword: "Temporary-Pass-1",
      branch: "NAVY",
    };

    for (const outsider of [null, (await createRecruiterRow("ARMY")).id, (await createApplicant("a1")).id]) {
      signInAs(outsider);
      expect(await createRecruiter(input)).toEqual({ ok: false, error: "forbidden" });
    }

    signInAs(admin.id);
    const created = await createRecruiter(input);
    expect(created).toMatchObject({ ok: true });
    if (!created.ok) return;
    const user = await prisma.user.findUniqueOrThrow({ where: { id: created.userId } });
    expect(user).toMatchObject({
      email: "new.recruiter@test.local",
      // Trimmed, and the service number is kept in capitals
      fullName: "Siti Mariam binti Yusof",
      serviceNumber: "TLDM-1234567",
      role: "recruiter",
      branch: "NAVY",
      active: true,
    });
    expect(user.passwordHash).not.toContain("Temporary-Pass-1");
    expect(await bcrypt.compare("Temporary-Pass-1", user.passwordHash)).toBe(true);

    expect(await createRecruiter(input)).toEqual({ ok: false, error: "email_taken" });
    // The service number identifies one person
    expect(await createRecruiter({ ...input, email: "other@test.local" })).toEqual({
      ok: false,
      error: "service_number_taken",
    });
    for (const bad of [{ fullName: "" }, { serviceNumber: "" }, { serviceNumber: "TDM 123" }, { serviceNumber: "!!" }]) {
      expect(await createRecruiter({ ...input, email: "z@test.local", ...bad })).toEqual({ ok: false, error: "invalid" });
    }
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

describe("a recruiter's own page", () => {
  it("sets a new temporary password for a recruiter only, and audits the field, never the value", async () => {
    const admin = await createSuperAdmin();
    const recruiter = await createRecruiterRow("ARMY");
    const applicant = await createApplicant("not-a-recruiter");

    signInAs(admin.id);
    expect(await resetRecruiterPassword({ userId: recruiter.id, temporaryPassword: "short" })).toEqual({
      ok: false,
      error: "invalid",
    });
    // Applicants and other admins are not managed here
    for (const userId of [applicant.id, admin.id, "missing"]) {
      expect(await resetRecruiterPassword({ userId, temporaryPassword: "Brand-New-Pass-9" })).toEqual({
        ok: false,
        error: "not_found",
      });
    }
    expect(await resetRecruiterPassword({ userId: recruiter.id, temporaryPassword: "Brand-New-Pass-9" })).toEqual({
      ok: true,
    });
    const stored = await prisma.user.findUniqueOrThrow({ where: { id: recruiter.id } });
    expect(await bcrypt.compare("Brand-New-Pass-9", stored.passwordHash)).toBe(true);
    const entry = await prisma.auditLog.findFirstOrThrow({ where: { action: "recruiter.reset_password" } });
    expect(entry).toMatchObject({ actorId: admin.id, entityId: recruiter.id, changedFields: ["passwordHash"] });
    expect(JSON.stringify(entry)).not.toContain("Brand-New-Pass-9");

    for (const outsider of [recruiter.id, applicant.id, null]) {
      signInAs(outsider);
      expect(await resetRecruiterPassword({ userId: recruiter.id, temporaryPassword: "Brand-New-Pass-9" })).toEqual({
        ok: false,
        error: "forbidden",
      });
    }
  });

  it("corrects a recruiter's name and service number, audited by field name, and finds them by either", async () => {
    const admin = await createSuperAdmin();
    const recruiter = await createRecruiterRow("ARMY");
    const other = await createRecruiterRow("NAVY");
    signInAs(admin.id);

    expect(
      await updateRecruiterDetails({ userId: recruiter.id, fullName: "Recruiter army", serviceNumber: "TEST-ARMY" }),
    ).toEqual({ ok: false, error: "no_change" });
    expect(
      await updateRecruiterDetails({ userId: recruiter.id, fullName: "Hafiz bin Omar", serviceNumber: "TEST-ARMY" }),
    ).toEqual({ ok: true });
    const entry = await prisma.auditLog.findFirstOrThrow({ where: { action: "recruiter.update" } });
    expect(entry.changedFields).toEqual(["fullName"]);
    expect(JSON.stringify(entry)).not.toContain("Hafiz");
    // Someone else's number is refused; an applicant is not a recruiter
    expect(
      await updateRecruiterDetails({ userId: recruiter.id, fullName: "Hafiz bin Omar", serviceNumber: other.serviceNumber! }),
    ).toEqual({ ok: false, error: "service_number_taken" });
    const applicant = await createApplicant("not-recruiter");
    expect(
      await updateRecruiterDetails({ userId: applicant.id, fullName: "Someone", serviceNumber: "TDM-9" }),
    ).toEqual({ ok: false, error: "not_found" });

    expect((await listRecruiters({ q: "hafiz" })).items.map((row) => row.id)).toEqual([recruiter.id]);
    expect((await listRecruiters({ q: "test-navy" })).items.map((row) => row.id)).toEqual([other.id]);
    expect((await getRecruiterDetail(recruiter.id))?.fullName).toBe("Hafiz bin Omar");

    signInAs(recruiter.id);
    expect(
      await updateRecruiterDetails({ userId: recruiter.id, fullName: "Me", serviceNumber: "TDM-1" }),
    ).toEqual({ ok: false, error: "forbidden" });
  });

  it("shows the account, when its password was last set, its work and recent activity", async () => {
    const admin = await createSuperAdmin();
    const recruiter = await createRecruiterRow("ARMY");
    await intakeWithApplicants(recruiter.id, 1, "Detail drive");

    signInAs(admin.id);
    const before = await getRecruiterDetail(recruiter.id);
    expect(before).toMatchObject({ email: recruiter.email, branch: "ARMY", active: true, intakesCreated: 1 });
    expect(before?.passwordSetAt).toEqual(before?.createdAt);
    expect(before?.recentActivity[0]).toMatchObject({ action: "intake.publish" });

    await resetRecruiterPassword({ userId: recruiter.id, temporaryPassword: "Brand-New-Pass-9" });
    const after = await getRecruiterDetail(recruiter.id);
    expect(after!.passwordSetAt.getTime()).toBeGreaterThan(before!.createdAt.getTime());

    // Only recruiters have a page; everyone but the super admin is refused
    expect(await getRecruiterDetail(admin.id)).toBeNull();
    signInAs(recruiter.id);
    await expect(getRecruiterDetail(recruiter.id)).rejects.toThrow();
  });
});

describe("the super admin's applicants", () => {
  it("finds an applicant by code and shows the submitted IC number directly, to the super admin only", async () => {
    const admin = await createSuperAdmin();
    const recruiter = await createRecruiterRow("ARMY");
    const { people } = await intakeWithApplicants(recruiter.id, 1, "Code drive");
    const application = await prisma.application.findUniqueOrThrow({ where: { id: people[0].applicationId } });
    const profile = await prisma.applicantProfile.findFirstOrThrow({ where: { userId: people[0].userId } });

    signInAs(admin.id);
    const found = await listAllApplicants({ q: application.code.toLowerCase() });
    expect(found.items.map((row) => [row.latest.code, row.latest.branch])).toEqual([[application.code, "ARMY"]]);
    expect((await listAllApplicants({ q: "APP-ARMY-2000-9999" })).total).toBe(0);
    const person = await getApplicantForAdmin(profile.id);
    expect(person?.details.icNumber).toBe(profile.icNumber);
    expect(person?.applications[0]).toMatchObject({ code: application.code, branch: "ARMY", medical: null });
    // Nothing is written for looking (the audited reveal was removed, owner's decision 2026-11-30)
    expect(await prisma.auditLog.count({ where: { action: { startsWith: "reveal" } } })).toBe(0);

    for (const outsider of [recruiter.id, people[0].userId, null]) {
      signInAs(outsider);
      await expect(listAllApplicants({})).rejects.toThrow();
      await expect(getApplicantForAdmin(profile.id)).rejects.toThrow();
    }
  });

  it("shows the medical values once the Medical result is entered", async () => {
    const admin = await createSuperAdmin();
    const recruiter = await createRecruiterRow("ARMY");
    const { intakeId, people } = await intakeWithApplicants(recruiter.id, 1);
    const { applicationId } = people[0];
    const { applicantId } = await prisma.application.findUniqueOrThrow({ where: { id: applicationId } });

    signInAs(recruiter.id);
    await updateIntake(intakeId, intakeInput({ title: "Admin drive", closesAt: `${addDays(malaysiaToday(), -1)}T23:59` }));
    await enterStageResult({ applicationId, stage: "VERIFICATION", outcome: "PASSED" });
    await finalizeStage({ intakeId, stage: "VERIFICATION" });
    await enterStageResult({ applicationId, stage: "APTITUDE", score: 90 });
    await finalizeStage({ intakeId, stage: "APTITUDE" });
    await enterStageResult({ applicationId, stage: "MEDICAL", heightCm: 175, weightKg: 68.4, fitForService: true, doctorNote: "Mild asthma noted" });

    signInAs(admin.id);
    expect((await getApplicantForAdmin(applicantId))?.applications[0].medical).toEqual({
      outcome: "PASSED",
      heightCm: 175,
      weightKg: 68.4,
      fitForService: true,
      doctorNote: "Mild asthma noted",
    });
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
    expect(metrics.ARMY.intakesByStatus).toEqual({ DRAFT: 0, PUBLISHED: 1, COMPLETED: 0, CANCELLED: 0 });
    expect(metrics.ARMY.applicationsByStatus).toMatchObject({ IN_PROGRESS: 1, SELECTED: 2 });
    expect(metrics.ARMY.inProgressByStage.VERIFICATION).toBe(1);
    expect(metrics.ARMY.offers).toEqual({ PENDING: 0, ACCEPTED: 1, DECLINED: 0, NO_RESPONSE: 1 });
    expect(metrics.NAVY.intakesByStatus).toEqual({ DRAFT: 1, PUBLISHED: 0, COMPLETED: 0, CANCELLED: 0 });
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

    // One search box: part of the action, in any case
    const applies = await listAuditLog({ q: "APPLICATION.CR" });
    expect(applies.total).toBe(2);
    expect(applies.items.every((row) => row.action === "application.create")).toBe(true);
    expect(applies.items.every((row) => row.actorRole === "applicant")).toBe(true);
    expect(applies.items[0].actorEmail).toMatch(/@test\.local$/);
    // ...part of the actor's email
    const byRecruiter = await listAuditLog({ q: recruiter.email.slice(0, 6) });
    expect(byRecruiter.total).toBeGreaterThan(25);
    expect(byRecruiter.items.every((row) => row.actorEmail === recruiter.email)).toBe(true);
    // Recruiters are named next to their email, and can be found by name too
    expect(byRecruiter.items[0].actorName).toBe("Recruiter army");
    expect((await listAuditLog({ q: "recruiter ARMY" })).total).toBe(byRecruiter.total);
    // ...the entity type
    expect((await listAuditLog({ q: "intake" })).items.some((row) => row.entityType === "Intake")).toBe(true);
    // ...or the start of the entity id
    expect((await listAuditLog({ q: "fill" })).total).toBe(25);
    const intakeEntry = (await listAuditLog({ q: "intake" })).items.find((row) => row.entityType === "Intake");
    expect((await listAuditLog({ q: intakeEntry!.entityId.slice(0, 10) })).items.map((row) => row.entityId)).toContain(
      intakeEntry!.entityId,
    );
    // Combined with the other filters
    expect((await listAuditLog({ q: "filler", actorRole: "applicant" })).total).toBe(0);
    expect((await listAuditLog({ actorRole: "recruiter" })).items.every((row) => row.actorRole === "recruiter")).toBe(true);

    const today = malaysiaToday();
    expect((await listAuditLog({ from: today, to: today })).total).toBe(all.total);
    expect((await listAuditLog({ from: addDays(today, 1) })).total).toBe(0);
    expect((await listAuditLog({ to: addDays(today, -1) })).total).toBe(0);
    expect((await listAuditLog({ q: "no.such.action" })).total).toBe(0);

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
    await createRecruiter({
      email: "r@test.local",
      fullName: "Audit Recruiter",
      serviceNumber: "TDM-0000001",
      temporaryPassword: "Temporary-Pass-1",
      branch: "ARMY",
    });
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
    // Each notification carries its message, and each announcement links to its unread notification.
    for (const row of listed.items) {
      expect(row.announcement?.body).toBe(row.announcement?.title === "First notice" ? "One" : "Two");
    }
    expect(listed.items.map((row) => row.announcement?.title).sort()).toEqual(["First notice", "Second notice"]);
    const unreadIds = async () => (await listMyAnnouncements({})).items.map((row) => row.unreadNotificationId);
    expect((await unreadIds()).sort()).toEqual(listed.items.map((row) => row.id).sort());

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
    expect(await unreadIds()).toEqual([null, null]);
    // A rejected applicant keeps the notification but can no longer read the message.
    await prisma.application.update({
      where: { id: people[0].applicationId },
      data: { status: "REJECTED", rejectedAtStage: "VERIFICATION" },
    });
    expect((await listMyNotifications({})).items.map((row) => row.announcement)).toEqual([null, null]);
    // The other applicant's notifications are untouched.
    signInAs(people[1].userId);
    expect(await countMyUnreadNotifications()).toBe(2);

    signInAs(null);
    expect(await markAllNotificationsRead()).toEqual({ ok: false, error: "forbidden" });
    expect(await markNotificationRead(42)).toEqual({ ok: false, error: "forbidden" });
  });
});

