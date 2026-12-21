import { readFileSync } from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";
import { expect, it } from "vitest";
import { applyToIntake } from "@/app/actions/application";
import { createIntake, publishIntake, updateIntake } from "@/app/actions/intake";
import { finalizeStage, setStageSchedule } from "@/app/actions/stage";
import type { Gender } from "@/generated/prisma/enums";
import { addDays, fromMalaysiaDateTime, malaysiaToday } from "@/lib/clock";
import { BCRYPT_ROUNDS } from "@/lib/config";
import { prisma } from "@/lib/db";
import { STAGE_ORDER } from "@/lib/pipeline";
import { newStorageKey, saveFile } from "@/lib/storage";
import type { IntakeInput } from "@/lib/validation/intake";
import { intakeInput, signInAs } from "../tests/integration/helpers";
import { LIMIT_INTAKE, PANEL_SETS, makeName, makePick, type PanelSet, type Pick } from "./panel-cohort";
import { fillCurrentStage } from "./panel-fill";

// Loads two intakes per set, one open and one waiting at final selection, through the real Server Actions with a
// simulated login. All data is fake. Run with: npm run demo:load

const APPLICANTS = 300;
const QUOTA = 100;
const DEMO_PASSWORD = "Demo-Passw0rd!";
const TIMES = { VERIFICATION: "09:00", APTITUDE: "08:30", MEDICAL: "08:00", PHYSICAL: "07:00", INTERVIEW: "09:00" } as const;

// Folder holding the sample document images, which are not committed
const DOCS_DIR = process.env.DEMO_DOCS_DIR ?? process.cwd();
const DOCUMENT_FILES = [
  { kind: "IC_COPY", file: "IC Demo.jpg", name: "ic-copy.jpg" },
  { kind: "ACADEMIC_CERTIFICATE", file: "SPM Certificate Demo.jpg", name: "certificate.jpg" },
  { kind: "PHOTO", file: "Passport Image Demo.jpg", name: "passport-photo.jpg" },
] as const;

interface StoredFile {
  kind: (typeof DOCUMENT_FILES)[number]["kind"];
  fileName: string;
  storagePath: string;
  contentType: string;
  sizeBytes: number;
}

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

const usedIcNumbers = new Set<string>();

function icNumber(pick: Pick, dateOfBirth: string, gender: Gender): string {
  const birth = dateOfBirth.slice(2).replaceAll("-", "");
  for (;;) {
    const state = String(pick(1, 14)).padStart(2, "0");
    const serial = String(pick(0, 999)).padStart(3, "0");
    const candidate = `${birth}${state}${serial}${pick(0, 4) * 2 + (gender === "MALE" ? 1 : 0)}`;
    if (usedIcNumbers.has(candidate)) continue;
    usedIcNumbers.add(candidate);
    return candidate;
  }
}

interface NewApplicant {
  email: string;
  fullName: string;
  gender: Gender;
  phone: string;
}

async function createApplicant(pick: Pick, passwordHash: string, files: StoredFile[], person: NewApplicant): Promise<string> {
  // Birth years that fit the intake's 18 to 25 age range
  const dateOfBirth = `${pick(2003, 2007)}-${String(pick(1, 12)).padStart(2, "0")}-${String(pick(1, 28)).padStart(2, "0")}`;
  const user = await prisma.user.create({
    data: {
      email: person.email,
      passwordHash,
      role: "applicant",
      profile: {
        create: {
          fullName: person.fullName,
          icNumber: icNumber(pick, dateOfBirth, person.gender),
          dateOfBirth: new Date(`${dateOfBirth}T00:00:00Z`),
          gender: person.gender,
          education: pick(0, 4) === 0 ? "DIPLOMA" : "SPM",
          cgpa: null,
          phone: person.phone,
          address: `No. ${pick(1, 88)}, Jalan Contoh ${pick(1, 12)}, Kuala Lumpur`,
          documents: { create: files },
        },
      },
    },
  });
  return user.id;
}

function enlistmentInput(set: { location: string }, title: string, opensAt: string, closesAt: string): IntakeInput {
  return intakeInput({
    title,
    track: "ENLISTMENT",
    quota: QUOTA,
    opensAt,
    closesAt,
    location: set.location,
    weights: { academic: 20, aptitude: 30, physical: 30, interview: 20 },
    ageMin: 18,
    ageMax: 25,
    minEducation: "SPM",
    minCgpa: null,
    minHeightCm: 155,
  });
}

const today = malaysiaToday();

async function openIntake(set: { location: string }, recruiterId: string, title: string, opensOn: string, closesOn: string) {
  signInAs(recruiterId);
  const input = enlistmentInput(set, title, `${opensOn}T08:00`, `${closesOn}T23:59`);
  const created = await createIntake(input, { acknowledgeOverlap: true });
  if (!created.ok) throw new Error(`create ${title} failed: ${JSON.stringify(created)}`);
  expect(await publishIntake(created.intakeId)).toMatchObject({ ok: true });
  return { intakeId: created.intakeId, code: created.code };
}

/** Creates the applicants, applies for them and spreads the application times over the window. */
async function addCohort(
  set: PanelSet,
  intake: { intakeId: string; code: string },
  context: { pick: Pick; passwordHash: string; files: StoredFile[]; group: string; names: Set<string> },
  window: { from: string; days: number },
): Promise<void> {
  const { pick, passwordHash, files, group, names } = context;
  const applicationIds: string[] = [];
  for (let index = 1; index <= APPLICANTS; index += 1) {
    const gender: Gender = pick(1, 100) <= 30 ? "FEMALE" : "MALE";
    let fullName = makeName(pick, gender);
    while (names.has(fullName)) fullName = makeName(pick, gender);
    names.add(fullName);
    const userId = await createApplicant(pick, passwordHash, files, {
      email: `${set.emailPrefix}${group}${String(index).padStart(3, "0")}@demo.atmjoin.test`,
      fullName,
      gender,
      phone: `01${pick(1, 9)}-${pick(100, 999)} ${pick(1000, 9999)}`,
    });
    signInAs(userId);
    const applied = await applyToIntake(intake.intakeId, {}, intake.code);
    if (!applied.ok) throw new Error(`apply failed: ${applied.error}`);
    applicationIds.push(applied.applicationId);
  }

  // Sorted to match the order of the application codes
  const offsets = applicationIds.map(() => pick(0, window.days * 24 * 60 - 1)).sort((a, b) => a - b);
  const start = fromMalaysiaDateTime(`${window.from}T08:00`).getTime();
  for (const [position, id] of applicationIds.entries()) {
    await prisma.application.update({ where: { id }, data: { appliedAt: new Date(start + offsets[position] * 60_000) } });
  }
}

async function scheduleStages(set: PanelSet, intakeId: string, firstDate: string): Promise<void> {
  for (const [index, stage] of STAGE_ORDER.entries()) {
    const result = await setStageSchedule({
      intakeId,
      stage,
      scheduledOn: addDays(firstDate, index * 7),
      scheduledTime: TIMES[stage],
      venue: set.location,
    });
    if (!result.ok) throw new Error(`schedule ${stage} failed: ${result.error}`);
  }
}

it.each(Object.values(PANEL_SETS))("loads the $key set", async (set) => {
  const titles = [set.liveTitle, set.selectionTitle];
  if ((await prisma.intake.count({ where: { title: { in: titles } } })) > 0) {
    console.log(`The ${set.key} set is already loaded; nothing changed.`);
    return;
  }
  const started = Date.now();
  const recruiter = await prisma.user.findUniqueOrThrow({
    where: { email: `recruiter.${set.branch.toLowerCase()}@demo.atmjoin.test` },
  });
  for (const { icNumber: taken } of await prisma.applicantProfile.findMany({ select: { icNumber: true } })) usedIcNumbers.add(taken);

  const pick = makePick(set.seed);
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, BCRYPT_ROUNDS);
  // Sharing one copy of each file is safe: the app never deletes a file that was sent with an application
  const context = { pick, passwordHash, files: await storeSampleFiles(), names: new Set<string>([set.backup.fullName]) };

  // Open intake with every generated applicant's Verification result entered
  const liveOpened = addDays(today, -21);
  const live = await openIntake(set, recruiter.id, set.liveTitle, liveOpened, addDays(today, 60));
  await addCohort(set, live, { ...context, group: "a" }, { from: liveOpened, days: 20 });
  signInAs(recruiter.id);
  await scheduleStages(set, live.intakeId, addDays(today, 7));
  expect(await fillCurrentStage(set, set.liveTitle)).toMatchObject({ stage: "VERIFICATION", filled: APPLICANTS, leftForRecruiter: [] });

  // Intake waiting at final selection. It stays open while applicants apply, then its closing date is moved back.
  const selectionOpened = addDays(today, -90);
  const selectionClosed = addDays(today, -50);
  const selection = await openIntake(set, recruiter.id, set.selectionTitle, selectionOpened, addDays(today, 1));
  await addCohort(set, selection, { ...context, group: "b" }, { from: selectionOpened, days: 40 });
  signInAs(recruiter.id);
  const closedInput = enlistmentInput(set, set.selectionTitle, `${selectionOpened}T08:00`, `${selectionClosed}T23:59`);
  expect(await updateIntake(selection.intakeId, closedInput, { acknowledgeOverlap: true })).toEqual({ ok: true });
  await scheduleStages(set, selection.intakeId, addDays(selectionClosed, 7));
  for (const stage of STAGE_ORDER) {
    expect(await fillCurrentStage(set, set.selectionTitle)).toMatchObject({ stage, leftForRecruiter: [] });
    // Interview is finalized together with final selection
    if (stage !== "INTERVIEW") expect(await finalizeStage({ intakeId: selection.intakeId, stage })).toMatchObject({ ok: true });
  }

  // The backup applicant has not applied, so their files could be deleted and must not be shared
  await createApplicant(pick, passwordHash, await storeSampleFiles(), { ...set.backup, gender: "MALE" });
  console.log(`Loaded the ${set.key} set in ${Math.round((Date.now() - started) / 1000)}s.`);
}, 900_000);

it("loads the empty intake for showing the application limit", async () => {
  if ((await prisma.intake.count({ where: { title: LIMIT_INTAKE.title } })) > 0) {
    console.log("The limit intake is already loaded; nothing changed.");
    return;
  }
  const recruiter = await prisma.user.findUniqueOrThrow({
    where: { email: `recruiter.${LIMIT_INTAKE.branch.toLowerCase()}@demo.atmjoin.test` },
  });
  const { code } = await openIntake(LIMIT_INTAKE, recruiter.id, LIMIT_INTAKE.title, addDays(today, -7), addDays(today, 60));
  console.log(`Loaded ${LIMIT_INTAKE.title} (${code}).`);
});
