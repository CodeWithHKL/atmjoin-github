import { readFileSync } from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";
import { expect, it } from "vitest";
import { postAnnouncement } from "@/app/actions/announcement";
import { applyToIntake, withdrawApplication } from "@/app/actions/application";
import { completeIntake, createIntake, publishIntake, updateIntake } from "@/app/actions/intake";
import { finalizeInterview, respondToOffer } from "@/app/actions/selection";
import { enterStageResult, finalizeStage, flagStageResult, setStageSchedule } from "@/app/actions/stage";
import type { Branch, EducationLevel, Gender, Stage, Track } from "@/generated/prisma/enums";
import { addDays, fromMalaysiaDateTime } from "@/lib/clock";
import { BCRYPT_ROUNDS } from "@/lib/config";
import { prisma } from "@/lib/db";
import { STAGE_ORDER } from "@/lib/pipeline";
import { previewFinalSelection } from "@/lib/queries/selection";
import { newStorageKey, saveFile } from "@/lib/storage";
import type { IntakeInput } from "@/lib/validation/intake";
import { intakeInput, signInAs } from "../tests/integration/helpers";
import { bell, chance, makePerson, one, pick, reserve } from "./realistic-people";

// Replaces the small demo intakes with larger cohorts and deletes old test intakes. All data is fake.
// Runs only on a copy of the development database named atmjoin_demo that already holds those intakes, not on a
// freshly seeded one.
const TARGET_DATABASE = "atmjoin_demo";
const TODAY = "2026-12-22";
const DEMO_PASSWORD = "Demo-Passw0rd!";
// Folder holding the sample document images, which are not committed
const DOCS_DIR = process.env.DEMO_DOCS_DIR ?? process.cwd();
const TIMES: Record<Stage, string> = { VERIFICATION: "09:00", APTITUDE: "08:30", MEDICAL: "08:00", PHYSICAL: "07:00", INTERVIEW: "09:00" };

const DOCUMENT_FILES = [
  { kind: "IC_COPY", file: "IC Demo.jpg", name: "ic-copy.jpg" },
  { kind: "ACADEMIC_CERTIFICATE", file: "SPM Certificate Demo.jpg", name: "certificate.jpg" },
  { kind: "PHOTO", file: "Passport Image Demo.jpg", name: "passport-photo.jpg" },
] as const;
type StoredFile = { kind: (typeof DOCUMENT_FILES)[number]["kind"]; fileName: string; storagePath: string; contentType: string; sizeBytes: number };

/** Stores one copy per kind for all applicants. Sharing is safe: the app never deletes a file sent with an application. */
async function storeSampleFiles(): Promise<StoredFile[]> {
  const stored: StoredFile[] = [];
  for (const { kind, file, name } of DOCUMENT_FILES) {
    const bytes = readFileSync(path.join(DOCS_DIR, file));
    const storagePath = newStorageKey();
    await saveFile(storagePath, bytes);
    stored.push({ kind, fileName: name, storagePath, contentType: "image/jpeg", sizeBytes: bytes.length });
  }
  return stored;
}

interface Member {
  applicationId: string;
  userId: string;
  gender: Gender;
}

let personNumber = 200;

async function createPerson(track: Track, opensOn: string, passwordHash: string, files: StoredFile[]) {
  personNumber += 1;
  const gender: Gender = chance(track === "ENLISTMENT" ? 28 : 38) ? "FEMALE" : "MALE";
  // Ages that fit the track's limits from the opening day until today
  const age = track === "ENLISTMENT" ? pick(18, 21) + pick(0, 2) : track === "OFFICER" ? pick(22, 26) : pick(24, 31);
  const dateOfBirth = addDays(opensOn, -(age * 365 + 10 + pick(0, 340)));
  const education: EducationLevel = track === "ENLISTMENT" ? (chance(22) ? "DIPLOMA" : "SPM") : "DEGREE";
  const person = makePerson(gender, dateOfBirth);
  const handle = person.fullName.toLowerCase().replace(/ (bin|binti|anak|a\/l|a\/p) /g, " ").split(" ").slice(0, 2).join(".");
  const user = await prisma.user.create({
    data: {
      email: `${handle}.${personNumber}@demo.atmjoin.test`,
      passwordHash,
      role: "applicant",
      profile: {
        create: {
          ...person,
          dateOfBirth: new Date(`${dateOfBirth}T00:00:00Z`),
          gender,
          education,
          cgpa: education === "DEGREE" ? (bell(276, 392) / 100).toFixed(2) : null,
          documents: { create: files },
        },
      },
    },
  });
  return { userId: user.id, gender };
}

const FAIL_PERCENT: Record<Stage, number> = { VERIFICATION: 6, APTITUDE: 12, MEDICAL: 9, PHYSICAL: 11, INTERVIEW: 8 };

async function enterResult(member: Member, stage: Stage, track: Track): Promise<void> {
  const fail = chance(FAIL_PERCENT[stage]);
  const female = member.gender === "FEMALE";
  const applicationId = member.applicationId;
  let result: Awaited<ReturnType<typeof enterStageResult>>;
  switch (stage) {
    case "VERIFICATION":
      result = await enterStageResult({
        applicationId,
        stage,
        outcome: fail ? "FAILED" : "PASSED",
        remark: fail
          ? one(["Academic certificate does not match the education stated.", "IC copy does not match the details in the profile.", "Certificate could not be verified with the institution."])
          : null,
      });
      break;
    case "APTITUDE":
      result = await enterStageResult({ applicationId, stage, score: fail ? pick(31, 48) : track === "ENLISTMENT" ? bell(51, 92) : bell(56, 96) });
      break;
    case "MEDICAL": {
      const heightCm = female ? bell(156, 171) : bell(161, 184);
      const overweight = fail && chance(35);
      const bmi = overweight ? pick(278, 305) / 10 : bell(190, 262) / 10;
      result = await enterStageResult({
        applicationId,
        stage,
        heightCm,
        weightKg: Math.round(bmi * (heightCm / 100) ** 2 * 10) / 10,
        fitForService: !fail || overweight,
        doctorNote: fail && !overweight
          ? one(["Visual acuity below the standard required for service.", "Hearing test below the required standard.", "Flat feet with pain on exertion; not fit for service."])
          : null,
      });
      break;
    }
    case "PHYSICAL":
      result = await enterStageResult({
        applicationId,
        stage,
        runSeconds: female ? (fail ? pick(912, 1005) : bell(745, 895)) : fail ? pick(792, 880) : bell(610, 775),
        pushUps: female ? bell(15, 32) : bell(30, 60),
        sitUps: female ? bell(25, 44) : bell(30, 58),
      });
      break;
    case "INTERVIEW":
      result = await enterStageResult({ applicationId, stage, score: fail ? pick(32, 48) : bell(54, 95), outcome: fail ? "FAILED" : "PASSED" });
      break;
  }
  if (!result.ok) throw new Error(`${stage} result failed: ${result.error}`);
}

interface RebuiltIntake {
  branch: Branch;
  track: Track;
  title: string;
  quota: number;
  applicants: number;
  location: string;
  venues: Record<Stage, string>;
  opensOn: string;
  closesOn: string;
  dates: Record<Stage, string>;
  /** Stage in progress, or null for a completed intake. */
  currentStage: Stage | null;
}

const afterClosing = (closesOn: string): Record<Stage, string> => ({
  VERIFICATION: addDays(closesOn, 5),
  APTITUDE: addDays(closesOn, 14),
  MEDICAL: addDays(closesOn, 24),
  PHYSICAL: addDays(closesOn, 33),
  INTERVIEW: addDays(closesOn, 42),
});
const venuesAt = (base: string, hospital = `Medical Centre, ${base}`): Record<Stage, string> => ({
  VERIFICATION: `Recruitment Office, ${base}`,
  APTITUDE: `Examination Hall, ${base}`,
  MEDICAL: hospital,
  PHYSICAL: `Parade Ground, ${base}`,
  INTERVIEW: `Officers' Mess, ${base}`,
});

const REBUILT: readonly RebuiltIntake[] = [
  { branch: "AIR_FORCE", track: "OFFICER", title: "Air Force Officer Cadet Intake 1/2026", quota: 15, applicants: 60, location: "Pangkalan Udara Kuantan, Pahang", venues: venuesAt("Pangkalan Udara Kuantan"), opensOn: "2026-02-02", closesOn: "2026-03-20", dates: afterClosing("2026-03-20"), currentStage: null },
  { branch: "ARMY", track: "ENLISTMENT", title: "Army Enlistment Intake 1/2026", quota: 60, applicants: 180, location: "Kem Segenting, Port Dickson, Negeri Sembilan", venues: venuesAt("Kem Segenting"), opensOn: "2026-03-02", closesOn: "2026-04-15", dates: afterClosing("2026-04-15"), currentStage: null },
  { branch: "NAVY", track: "ENLISTMENT", title: "Navy Enlistment Intake 1/2026", quota: 50, applicants: 150, location: "Pangkalan TLDM Lumut, Perak", venues: venuesAt("Pangkalan TLDM Lumut"), opensOn: "2026-04-01", closesOn: "2026-05-15", dates: afterClosing("2026-05-15"), currentStage: null },
  { branch: "NAVY", track: "OFFICER", title: "Navy Officer Cadet Intake 2/2026", quota: 12, applicants: 48, location: "Pangkalan TLDM Lumut, Perak", venues: venuesAt("Pangkalan TLDM Lumut"), opensOn: "2026-08-03", closesOn: "2026-09-30", dates: { VERIFICATION: "2026-10-12", APTITUDE: "2026-11-02", MEDICAL: "2026-11-23", PHYSICAL: "2026-12-17", INTERVIEW: "2027-01-12" }, currentStage: "PHYSICAL" },
  { branch: "ARMY", track: "SPECIALIST", title: "Army Specialist Medical Officers 2026", quota: 8, applicants: 30, location: "Kem Sungai Besi, Kuala Lumpur", venues: venuesAt("Kem Sungai Besi", "Hospital Angkatan Tentera, Kem Sungai Besi"), opensOn: "2026-10-26", closesOn: "2026-11-30", dates: { VERIFICATION: "2026-12-07", APTITUDE: "2026-12-18", MEDICAL: "2027-01-06", PHYSICAL: "2027-01-20", INTERVIEW: "2027-02-03" }, currentStage: "APTITUDE" },
];

/** Open intakes that keep their applicants and gain more. */
const TOPPED_UP = [
  { title: "Air Force Enlistment Intake 3/2026", track: "ENLISTMENT", add: 200, wasEmpty: true, from: "2026-11-30", verifiedPercent: 60 },
  { title: "Air Force Specialist Air Traffic Controllers 2026", track: "SPECIALIST", add: 22, wasEmpty: false, from: "2026-11-23", verifiedPercent: 55 },
  { title: "Navy Specialist Marine Engineers 2026", track: "SPECIALIST", add: 23, wasEmpty: false, from: "2026-11-20", verifiedPercent: 55 },
] as const;

const REMOVED_TITLES = ["Army Enlistment Bulk Selection Test", "Intake Test 1", "Intake Testing", ...REBUILT.map(({ title }) => title)];
const REMOVED_EMAIL = "abc@gmail.com";

function inputFor(intake: RebuiltIntake, closesOn: string): IntakeInput {
  const byTrack: Record<Track, Partial<IntakeInput>> = {
    OFFICER: { weights: { academic: 30, aptitude: 25, physical: 20, interview: 25 }, ageMin: 18, ageMax: 30, minEducation: "DEGREE", minCgpa: 2.75 },
    ENLISTMENT: { weights: { academic: 20, aptitude: 30, physical: 30, interview: 20 }, ageMin: 18, ageMax: 25, minEducation: "SPM", minCgpa: null },
    SPECIALIST: { weights: { academic: 30, aptitude: 25, physical: 15, interview: 30 }, ageMin: 21, ageMax: 35, minEducation: "DEGREE", minCgpa: 2.75 },
  };
  return intakeInput({
    title: intake.title,
    track: intake.track,
    quota: intake.quota,
    opensAt: `${intake.opensOn}T08:00`,
    closesAt: `${closesOn}T23:59`,
    location: intake.location,
    minHeightCm: 155,
    ...byTrack[intake.track],
  });
}

/**
 * Deletes the intakes, their related records and any account left without an application. Disables the append-only
 * triggers while it runs, so it must never run on the real database.
 */
async function removeOldIntakes(): Promise<void> {
  const guarded = ["AuditLog", "ApplicationAnswer", "ApplicationDocument"];
  const titles = REMOVED_TITLES.map((title) => `'${title}'`).join(",");
  const statements = [
    ...guarded.map((table) => `ALTER TABLE "${table}" DISABLE TRIGGER USER`),
    `CREATE TEMP TABLE gone_intake ON COMMIT DROP AS SELECT id FROM "Intake" WHERE title IN (${titles})`,
    `CREATE TEMP TABLE gone_app ON COMMIT DROP AS SELECT a.id, a."applicantId" FROM "Application" a
       JOIN "ApplicantProfile" p ON p.id = a."applicantId" JOIN "User" u ON u.id = p."userId"
       WHERE a."intakeId" IN (SELECT id FROM gone_intake) OR u.email = '${REMOVED_EMAIL}'`,
    `CREATE TEMP TABLE gone_profile ON COMMIT DROP AS SELECT p.id, p."userId" FROM "ApplicantProfile" p
       WHERE p.id IN (SELECT "applicantId" FROM gone_app)
       AND NOT EXISTS (SELECT 1 FROM "Application" a WHERE a."applicantId" = p.id AND a.id NOT IN (SELECT id FROM gone_app))`,
    `CREATE TEMP TABLE gone_entity ON COMMIT DROP AS SELECT id FROM gone_intake UNION SELECT id FROM gone_app
       UNION SELECT id FROM gone_profile UNION SELECT "userId" FROM gone_profile
       UNION SELECT id FROM "StageResult" WHERE "applicationId" IN (SELECT id FROM gone_app)
       UNION SELECT id FROM "IntakeStage" WHERE "intakeId" IN (SELECT id FROM gone_intake)
       UNION SELECT id FROM "Announcement" WHERE "intakeId" IN (SELECT id FROM gone_intake)
       UNION SELECT id FROM "Document" WHERE "profileId" IN (SELECT id FROM gone_profile)`,
    `DELETE FROM "AuditLog" WHERE "entityId" IN (SELECT id FROM gone_entity) OR "actorId" IN (SELECT "userId" FROM gone_profile)`,
    ...["StageResult", "ApplicationAnswer", "ApplicationDocument"].map((table) => `DELETE FROM "${table}" WHERE "applicationId" IN (SELECT id FROM gone_app)`),
    `DELETE FROM "Application" WHERE id IN (SELECT id FROM gone_app)`,
    ...["Document", "ProfileAnswer"].map((table) => `DELETE FROM "${table}" WHERE "profileId" IN (SELECT id FROM gone_profile)`),
    `DELETE FROM "ApplicantProfile" WHERE id IN (SELECT id FROM gone_profile)`,
    `DELETE FROM "Notification" WHERE "userId" IN (SELECT "userId" FROM gone_profile)`,
    `DELETE FROM "User" WHERE id IN (SELECT "userId" FROM gone_profile)`,
    `DELETE FROM "LoginAttempt" WHERE key = '${REMOVED_EMAIL}'`,
    ...["Announcement", "IntakeStage", "PhysicalBenchmark", "IntakeRequirement"].map((table) => `DELETE FROM "${table}" WHERE "intakeId" IN (SELECT id FROM gone_intake)`),
    `DELETE FROM "Intake" WHERE id IN (SELECT id FROM gone_intake)`,
    ...guarded.map((table) => `ALTER TABLE "${table}" ENABLE TRIGGER USER`),
  ];
  await prisma.$transaction(
    async (tx) => {
      for (const statement of statements) await tx.$executeRawUnsafe(statement);
    },
    { timeout: 120_000 },
  );
}

async function applyAs(userId: string, intake: { id: string; code: string }): Promise<string> {
  signInAs(userId);
  const applied = await applyToIntake(intake.id, {}, intake.code);
  if (!applied.ok) throw new Error(`apply failed: ${JSON.stringify(applied)}`);
  return applied.applicationId;
}

const clockTime = (fromHour: number, toHour: number) => `${String(pick(fromHour, toHour)).padStart(2, "0")}:${String(pick(0, 59)).padStart(2, "0")}`;

/** Spreads application times, with more near the opening and closing dates. Sorted to match the application codes. */
async function spreadApplicationTimes(members: readonly Member[], from: string, to: string): Promise<void> {
  const span = Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
  const times = members
    .map(() => {
      const share = pick(0, 1000) / 1000;
      const day = Math.floor(span * (chance(65) ? share ** 1.7 : 1 - share ** 2.2));
      return fromMalaysiaDateTime(`${addDays(from, day)}T${chance(60) ? clockTime(17, 22) : clockTime(8, 16)}`);
    })
    .sort((a, b) => a.getTime() - b.getTime());
  for (const [position, member] of members.entries()) {
    const appliedAt = times[position];
    await prisma.application.update({ where: { id: member.applicationId }, data: { appliedAt } });
    await prisma.user.updateMany({
      where: { id: member.userId, createdAt: { gt: appliedAt } },
      data: { createdAt: new Date(appliedAt.getTime() - pick(20, 4000) * 60_000) },
    });
  }
}

async function stillAt(intakeId: string, stage: Stage, members: readonly Member[]): Promise<Member[]> {
  const live = await prisma.application.findMany({ where: { intakeId, status: "IN_PROGRESS", currentStage: stage }, select: { id: true } });
  const ids = new Set(live.map(({ id }) => id));
  return members.filter(({ applicationId }) => ids.has(applicationId));
}

/** Moves a stage's entry and finalize times to the dates it was held. */
async function backdateStage(intakeId: string, stage: Stage, heldOn: string): Promise<void> {
  const finalizedAt = fromMalaysiaDateTime(`${addDays(heldOn, 3)}T${clockTime(15, 17)}`);
  const results = await prisma.stageResult.findMany({
    where: { stage, enteredAt: { not: null }, application: { intakeId } },
    select: { id: true, lockedAt: true },
  });
  for (const { id, lockedAt } of results) {
    const enteredAt = fromMalaysiaDateTime(`${addDays(heldOn, pick(0, 2))}T${clockTime(9, 16)}`);
    await prisma.stageResult.update({ where: { id }, data: { enteredAt, ...(lockedAt ? { lockedAt: finalizedAt } : {}) } });
  }
  await prisma.intakeStage.updateMany({ where: { intakeId, stage, finalizedAt: { not: null } }, data: { finalizedAt } });
}

async function scheduleAll(intakeId: string, dates: Record<Stage, string>, venues: Record<Stage, string>): Promise<void> {
  for (const stage of STAGE_ORDER) {
    const result = await setStageSchedule({ intakeId, stage, scheduledOn: dates[stage], scheduledTime: TIMES[stage], venue: venues[stage] });
    if (!result.ok) throw new Error(`schedule ${stage} failed: ${result.error}`);
  }
}

async function confirmSelection(intake: RebuiltIntake, id: string, code: string, recruiterId: string): Promise<void> {
  const interview = intake.dates.INTERVIEW;
  const preview = await previewFinalSelection(id, {});
  if (!preview || !preview.ok) throw new Error(`preview ${intake.title} failed`);
  expect(await finalizeInterview({ intakeId: id, fingerprint: preview.fingerprint })).toMatchObject({ ok: true });
  await backdateStage(id, "INTERVIEW", interview);
  const selected = await prisma.application.findMany({
    where: { intakeId: id, status: "SELECTED" },
    orderBy: { rank: "asc" },
    select: { id: true, applicant: { select: { userId: true } } },
  });
  for (const [position, application] of selected.entries()) {
    // About 1 in 12 declines and 1 in 15 does not respond
    if (position % 15 === 11) continue;
    signInAs(application.applicant.userId);
    const response = position % 12 === 5 ? "DECLINED" : "ACCEPTED";
    expect(await respondToOffer({ applicationId: application.id, response, confirmCode: code })).toMatchObject({ ok: true });
    const offerRespondedAt = fromMalaysiaDateTime(`${addDays(interview, pick(4, 13))}T${clockTime(10, 22)}`);
    await prisma.application.update({ where: { id: application.id }, data: { offerRespondedAt } });
  }
  signInAs(recruiterId);
  expect(await completeIntake(id)).toMatchObject({ ok: true });
  await prisma.application.updateMany({
    where: { intakeId: id, status: "SELECTED" },
    data: { offerDeadline: new Date(`${addDays(interview, 17)}T00:00:00Z`) },
  });
  await prisma.intake.update({ where: { id }, data: { completedAt: fromMalaysiaDateTime(`${addDays(interview, 21)}T11:20`) } });
}

async function runIntake(intake: RebuiltIntake, code: string, recruiterId: string, passwordHash: string, files: StoredFile[]): Promise<void> {
  signInAs(recruiterId);
  // Stays open while applicants apply; the actual closing date is set below
  const created = await createIntake(inputFor(intake, addDays(TODAY, 28)), { acknowledgeOverlap: true });
  if (!created.ok) throw new Error(`create ${intake.title} failed: ${JSON.stringify(created)}`);
  const id = created.intakeId;
  expect(await publishIntake(id)).toMatchObject({ ok: true });
  // Reuse the code of the intake it replaces
  await prisma.intake.update({ where: { id }, data: { code, createdAt: fromMalaysiaDateTime(`${addDays(intake.opensOn, -10)}T10:15`) } });

  const members: Member[] = [];
  for (let count = 0; count < intake.applicants; count += 1) {
    const person = await createPerson(intake.track, intake.opensOn, passwordHash, files);
    members.push({ ...person, applicationId: await applyAs(person.userId, { id, code }) });
  }
  signInAs(recruiterId);
  expect(await updateIntake(id, inputFor(intake, intake.closesOn), { acknowledgeOverlap: true })).toMatchObject({ ok: true });
  await scheduleAll(id, intake.dates, intake.venues);

  for (const stage of STAGE_ORDER) {
    // About 2% withdraw before each stage from Aptitude to Physical
    if (stage !== "VERIFICATION" && stage !== "INTERVIEW") {
      for (const member of await stillAt(id, stage, members)) {
        if (!chance(2)) continue;
        signInAs(member.userId);
        expect(await withdrawApplication(member.applicationId, code)).toMatchObject({ ok: true });
        const withdrawnAt = fromMalaysiaDateTime(`${addDays(intake.dates[stage], -2)}T${clockTime(18, 22)}`);
        await prisma.application.update({ where: { id: member.applicationId }, data: { withdrawnAt } });
      }
      signInAs(recruiterId);
    }
    const waiting = await stillAt(id, stage, members);
    if (stage === intake.currentStage) {
      // Partly entered: 65% have results, two are flagged and the rest are pending
      const entered = Math.ceil(waiting.length * 0.65);
      for (const member of waiting.slice(0, entered)) await enterResult(member, stage, intake.track);
      const remarks = ["Applicant reported unwell on the day; to be reassessed.", "Recorded value looks wrong; check the score sheet."];
      for (const [position, remark] of remarks.entries()) {
        const { applicationId } = waiting[entered + position * 3];
        expect(await flagStageResult({ applicationId, stage, remark })).toMatchObject({ ok: true });
      }
      await backdateStage(id, stage, intake.dates[stage]);
      break;
    }
    const resolved = stage === "VERIFICATION" ? waiting[3].applicationId : null;
    if (resolved) {
      expect(await flagStageResult({ applicationId: resolved, stage, remark: "IC copy is blurred; asked the applicant to bring the original." })).toMatchObject({ ok: true });
      expect(await enterStageResult({ applicationId: resolved, stage, outcome: "PASSED", remark: "Original IC checked in person." })).toMatchObject({ ok: true });
    }
    for (const member of waiting) if (member.applicationId !== resolved) await enterResult(member, stage, intake.track);
    if (stage === "INTERVIEW") continue;
    const finalized = await finalizeStage({ intakeId: id, stage });
    if (!finalized.ok) throw new Error(`finalize ${stage} failed: ${JSON.stringify(finalized)}`);
    await backdateStage(id, stage, intake.dates[stage]);
  }

  if (intake.currentStage === null) await confirmSelection(intake, id, code, recruiterId);
  else {
    const body = "Bring your IC and the schedule from your Applications page. Arrive 30 minutes early.";
    expect(await postAnnouncement({ intakeId: id, title: "What to bring to your next assessment", body })).toMatchObject({ ok: true });
  }
  await spreadApplicationTimes(members, intake.opensOn, intake.closesOn);
}

it("gives every intake a realistic cohort", async () => {
  const [{ name }] = await prisma.$queryRaw<{ name: string }[]>`SELECT current_database() AS name`;
  if (name !== TARGET_DATABASE) throw new Error(`Runs on the copy "${TARGET_DATABASE}" only, not on "${name}".`);
  if ((await prisma.intake.count({ where: { title: "Intake Test 1" } })) === 0) throw new Error("Already loaded; recreate the copy first.");
  const started = Date.now();

  const oldCodes = new Map((await prisma.intake.findMany({ select: { title: true, code: true } })).map(({ title, code }) => [title, code]));
  await removeOldIntakes();
  for (const person of await prisma.applicantProfile.findMany({ select: { fullName: true, icNumber: true } })) reserve(person);
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, BCRYPT_ROUNDS);
  const files = await storeSampleFiles();
  const recruiters = await prisma.user.findMany({ where: { role: "recruiter" }, select: { id: true, branch: true } });
  const recruiterOf = (branch: Branch): string => recruiters.find((recruiter) => recruiter.branch === branch)!.id;

  for (const intake of REBUILT) await runIntake(intake, oldCodes.get(intake.title)!, recruiterOf(intake.branch), passwordHash, files);

  // Rejected Navy applicants, some of whom apply to the Air Force intake
  const unsuccessful = await prisma.application.findMany({
    where: { intake: { title: "Navy Enlistment Intake 1/2026" }, status: "REJECTED", rejectedAtStage: { in: ["APTITUDE", "PHYSICAL"] } },
    select: { genderAtApply: true, applicant: { select: { userId: true } } },
  });
  for (const topUp of TOPPED_UP) {
    const intake = await prisma.intake.findFirstOrThrow({ where: { title: topUp.title } });
    if (topUp.wasEmpty) await prisma.intake.update({ where: { id: intake.id }, data: { opensAt: fromMalaysiaDateTime(`${topUp.from}T08:00`) } });
    const members: Member[] = [];
    for (let count = 0; count < topUp.add; count += 1) {
      const person = await createPerson(topUp.track, topUp.from, passwordHash, files);
      members.push({ ...person, applicationId: await applyAs(person.userId, intake) });
      const again = topUp.wasEmpty && count % 10 === 4 ? unsuccessful.pop() : undefined;
      if (again) {
        const { userId } = again.applicant;
        members.push({ userId, gender: again.genderAtApply, applicationId: await applyAs(userId, intake) });
      }
    }
    await spreadApplicationTimes(members, topUp.from, addDays(TODAY, -1));
    signInAs(recruiterOf(intake.branch));
    const entered = Math.floor((members.length * topUp.verifiedPercent) / 100);
    for (const member of members.slice(0, entered)) await enterResult(member, "VERIFICATION", topUp.track);
    const flagged = { applicationId: members[entered].applicationId, stage: "VERIFICATION", remark: "Certificate scan is cut off; asked the applicant for a clearer copy." };
    expect(await flagStageResult(flagged)).toMatchObject({ ok: true });
    if (topUp.wasEmpty) await scheduleAll(intake.id, afterClosing("2027-02-19"), venuesAt("Pangkalan Udara Subang"));
  }

  // Enter the remaining Medical results of the Army officer intake, leaving one pending and one flagged
  const officer = await prisma.intake.findFirstOrThrow({ where: { title: "Army Officer Cadet Intake 2/2026" } });
  signInAs(recruiterOf("ARMY"));
  for (const [namePart, heightCm, weightKg] of [["Alya Maisarah", 162, 55.5], ["Joel anak Bundan", 171, 66], ["Akmal Naim", 174, 70.5]] as const) {
    const application = await prisma.application.findFirstOrThrow({ where: { intakeId: officer.id, status: "IN_PROGRESS", fullNameAtApply: { startsWith: namePart } } });
    const medical = { applicationId: application.id, stage: "MEDICAL", heightCm, weightKg, fitForService: true, doctorNote: null };
    expect(await enterStageResult(medical)).toMatchObject({ ok: true });
  }
  const physical = { intakeId: officer.id, stage: "PHYSICAL", scheduledOn: "2027-01-05", scheduledTime: "07:00", venue: "Parade Ground, Kem Sungai Besi" };
  expect(await setStageSchedule(physical)).toMatchObject({ ok: true });

  console.log(`Done in ${Math.round((Date.now() - started) / 1000)}s; ${personNumber - 200} new applicants.`);
}, 580_000);
