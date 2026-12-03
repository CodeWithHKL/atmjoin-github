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
import { addDays, fromMalaysiaDateTime, malaysiaToday } from "@/lib/clock";
import { BCRYPT_ROUNDS } from "@/lib/config";
import { prisma } from "@/lib/db";
import { previewFinalSelection } from "@/lib/queries/selection";
import { newStorageKey, saveFile } from "@/lib/storage";
import type { IntakeInput } from "@/lib/validation/intake";
import { intakeInput, signInAs } from "../tests/integration/helpers";

// Fake data only, for screenshots: realistic-looking intakes, applicants and applications for every branch, run
// through the real Server Actions (auth stubbed) on the DEV database. Run it once on a freshly seeded database:
//   npx vitest run --config vitest.demo.config.ts scripts/demo-showcase.demo.ts
// Every name, IC number, phone number and address is invented.

const DEMO_PASSWORD = "Demo-Passw0rd!";
const STAGES: Stage[] = ["VERIFICATION", "APTITUDE", "MEDICAL", "PHYSICAL", "INTERVIEW"];

// The sample document images (not committed), sent as each applicant's core documents. DEMO_DOCS_DIR is the folder
// holding them (the project root by default).
const DOCS_DIR = process.env.DEMO_DOCS_DIR ?? process.cwd();
const DOCUMENT_FILES = {
  IC_COPY: { file: "IC Demo.jpg", name: "ic-copy.jpg" },
  ACADEMIC_CERTIFICATE: { file: "SPM Certificate Demo.jpg", name: "certificate.jpg" },
  PHOTO: { file: "Passport Image Demo.jpg", name: "passport-photo.jpg" },
} as const;

// ---------------------------------------------------------------------------------------------------------------
// People

const MALAY_MALE = ["Muhammad Aiman", "Ahmad Danial", "Mohd Hafiz", "Amirul Hakim", "Syafiq Iskandar", "Faris Imran", "Haziq Firdaus", "Irfan Hakimi", "Nazrin Azlan", "Luqman Hakim", "Adam Rayyan", "Iqbal Hazim", "Khairul Anuar", "Zulhilmi", "Akmal Naim", "Hariz Fikri", "Shahrul Nizam", "Azri Danish", "Aqil Haikal", "Fakhrul Razi"];
const MALAY_FEMALE = ["Nur Aisyah", "Nurul Izzati", "Farah Nadia", "Aina Sofea", "Nur Syahirah", "Puteri Balqis", "Alya Maisarah", "Hani Amira", "Zarina Atiqah", "Nur Hidayah", "Siti Khadijah", "Amira Natasha"];
const MALAY_FATHER = ["Rahman", "Ismail", "Hassan", "Abdullah", "Yusof", "Salleh", "Karim", "Zakaria", "Rosli", "Azman", "Hamzah", "Kamarudin", "Shamsul", "Roslan", "Mansor", "Ghazali", "Jamaluddin", "Rashid"];
const CHINESE_MALE = ["Tan Wei Liang", "Lim Zhi Hao", "Ng Kah Seng", "Ong Kai Xuan", "Goh Jun Hao", "Chan Wei Kang", "Teh Boon Keat", "Khoo Yi Xiang", "Loh Jia Jun", "Wong Zi Yang"];
const CHINESE_FEMALE = ["Chong Jia Wen", "Lee Mei Ling", "Teoh Shu Ying", "Yap Hui Min", "Lau Xin Yi", "Cheah Pei Shan"];
const INDIAN_MALE = ["Arjun a/l Subramaniam", "Vignesh a/l Murugan", "Pravin a/l Raju", "Harish a/l Ganesan", "Kishen a/l Maniam", "Sharvin a/l Nadarajan", "Deeban a/l Arumugam", "Navin a/l Chandran"];
const INDIAN_FEMALE = ["Kavitha a/p Ramasamy", "Thivya a/p Selvaraj", "Shalini a/p Krishnan", "Priyanka a/p Mohan"];
const EAST_MALE = ["Jeffery anak Ngalai", "Nelson anak Ugak", "Joel anak Bundan", "Ricky Gindol", "Alvin Majimbun", "Brandon anak Jelani", "Dexter Sumping"];
const EAST_FEMALE = ["Melissa anak Jimbun", "Clarissa Gimbang", "Fiona anak Lasah"];
const TOWNS = ["Kuantan, Pahang", "Ipoh, Perak", "Alor Setar, Kedah", "Kota Bharu, Kelantan", "Seremban, Negeri Sembilan", "Johor Bahru, Johor", "Kuching, Sarawak", "Kota Kinabalu, Sabah", "Melaka", "Shah Alam, Selangor", "Kuala Terengganu, Terengganu", "George Town, Pulau Pinang"];

// Small deterministic generator, so a rerun on a fresh database gives the same people and results
function makeRng(seed: number) {
  let state = seed;
  return (min: number, max: number) => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return min + Math.floor((state / 4294967296) * (max - min + 1));
  };
}
const pick = makeRng(2026);

interface Person {
  fullName: string;
  gender: Gender;
  email: string;
}

const used = new Set<string>();
const counters = { malayM: 0, malayF: 0, chineseM: 0, chineseF: 0, indianM: 0, indianF: 0, eastM: 0, eastF: 0 };

function nextPerson(index: number): Person {
  const female = index % 3 === 2;
  const group = ["malay", "malay", "chinese", "malay", "indian", "malay", "east", "malay", "chinese", "malay"][index % 10];
  let fullName = "";
  for (let attempt = 0; !fullName || used.has(fullName); attempt += 1) {
    if (group === "malay") {
      const given = female ? MALAY_FEMALE[counters.malayF++ % MALAY_FEMALE.length] : MALAY_MALE[counters.malayM++ % MALAY_MALE.length];
      const father = MALAY_FATHER[pick(0, MALAY_FATHER.length - 1)];
      fullName = `${given} ${female ? "binti" : "bin"} ${father}`;
    } else if (group === "chinese") {
      fullName = female ? CHINESE_FEMALE[counters.chineseF++ % CHINESE_FEMALE.length] : CHINESE_MALE[counters.chineseM++ % CHINESE_MALE.length];
    } else if (group === "indian") {
      fullName = female ? INDIAN_FEMALE[counters.indianF++ % INDIAN_FEMALE.length] : INDIAN_MALE[counters.indianM++ % INDIAN_MALE.length];
    } else {
      fullName = female ? EAST_FEMALE[counters.eastF++ % EAST_FEMALE.length] : EAST_MALE[counters.eastM++ % EAST_MALE.length];
    }
    // Pools are reused once exhausted: fall back to a Malay name, which has many combinations
    if (used.has(fullName) && attempt > 3) {
      const given = female ? MALAY_FEMALE[pick(0, MALAY_FEMALE.length - 1)] : MALAY_MALE[pick(0, MALAY_MALE.length - 1)];
      fullName = `${given} ${female ? "binti" : "bin"} ${MALAY_FATHER[pick(0, MALAY_FATHER.length - 1)]}`;
    }
  }
  used.add(fullName);
  const handle = fullName
    .toLowerCase()
    .replace(/ (bin|binti|anak|a\/l|a\/p) /g, " ")
    .split(" ")
    .slice(0, 2)
    .join(".");
  return { fullName, gender: female ? "FEMALE" : "MALE", email: `${handle}.${index}@demo.atmjoin.test` };
}

/** A fake but well-formed 12-digit IC number: date of birth, a state code, a serial and a gender digit. */
function icNumber(dateOfBirth: string, index: number, gender: Gender): string {
  const [year, month, day] = dateOfBirth.split("-");
  const state = String(1 + (index % 14)).padStart(2, "0");
  const serial = String(100 + index).padStart(3, "0");
  const genderDigit = gender === "MALE" ? 1 + 2 * pick(0, 4) : 2 * pick(0, 4);
  return `${year.slice(2)}${month}${day}${state}${serial}${genderDigit}`;
}

interface Applicant {
  userId: string;
  person: Person;
  track: Track;
}

let personIndex = 0;
let passwordHash = "";

async function makeApplicant(track: Track): Promise<Applicant> {
  personIndex += 1;
  const person = nextPerson(personIndex);
  // Ages that fit each track's default range on the day they apply
  const birthYear = track === "ENLISTMENT" ? pick(2002, 2007) : track === "OFFICER" ? pick(1998, 2004) : pick(1993, 2001);
  const dateOfBirth = `${birthYear}-${String(pick(1, 12)).padStart(2, "0")}-${String(pick(1, 28)).padStart(2, "0")}`;
  const education: EducationLevel = track === "ENLISTMENT" ? (pick(0, 4) === 0 ? "DIPLOMA" : "SPM") : "DEGREE";
  const cgpa = education === "DEGREE" ? (pick(285, 392) / 100).toFixed(2) : null;
  const user = await prisma.user.create({
    data: {
      email: person.email,
      passwordHash,
      role: "applicant",
      profile: {
        create: {
          fullName: person.fullName,
          icNumber: icNumber(dateOfBirth, personIndex, person.gender),
          dateOfBirth: new Date(`${dateOfBirth}T00:00:00Z`),
          gender: person.gender,
          education,
          cgpa,
          phone: `01${pick(1, 9)}-${pick(100, 999)} ${pick(1000, 9999)}`,
          address: `No. ${pick(1, 88)}, Jalan ${["Mawar", "Melati", "Kenanga", "Cempaka", "Seroja", "Dahlia"][pick(0, 5)]} ${pick(1, 12)}, ${TOWNS[pick(0, TOWNS.length - 1)]}`,
        },
      },
    },
    include: { profile: true },
  });
  await addCoreDocuments(user.profile!.id);
  return { userId: user.id, person, track };
}

const fileBytes = Object.fromEntries(
  Object.entries(DOCUMENT_FILES).map(([kind, { file }]) => [kind, readFileSync(path.join(DOCS_DIR, file))]),
) as Record<keyof typeof DOCUMENT_FILES, Buffer>;

async function addCoreDocuments(profileId: string): Promise<void> {
  for (const kind of Object.keys(DOCUMENT_FILES) as (keyof typeof DOCUMENT_FILES)[]) {
    const storagePath = newStorageKey();
    await saveFile(storagePath, fileBytes[kind]);
    await prisma.document.create({
      data: {
        profileId,
        kind,
        fileName: DOCUMENT_FILES[kind].name,
        storagePath,
        contentType: "image/jpeg",
        sizeBytes: fileBytes[kind].length,
      },
    });
  }
}

// ---------------------------------------------------------------------------------------------------------------
// Intakes

type Phase = "completed" | "in_progress" | "interview" | "open" | "draft";

interface ShowcaseIntake {
  branch: Branch;
  track: Track;
  title: string;
  quota: number;
  location: string;
  /** Malaysia time, "YYYY-MM-DDTHH:mm". */
  opensAt: string;
  /** The real close time; while applicants apply the intake stays open until the end of the month. */
  closesAt: string;
  phase: Phase;
  applicants: number;
  /** In progress: the stage the intake has reached (earlier ones are finalized). */
  currentStage?: Stage;
  /** Who fails where, by position in the cohort. */
  fails?: Partial<Record<Stage, number[]>>;
  /** Venue for the schedules. */
  venue: string;
}

const today = malaysiaToday();
const openUntil = `${addDays(today, 28)}T23:59`;

const INTAKES: ShowcaseIntake[] = [
  // Army (TDM)
  { branch: "ARMY", track: "ENLISTMENT", title: "Army Enlistment Intake 1/2026", quota: 12, location: "Kem Segenting, Port Dickson, Negeri Sembilan", opensAt: "2026-03-02T08:00", closesAt: "2026-04-15T23:59", phase: "completed", applicants: 24, fails: { VERIFICATION: [5], APTITUDE: [9, 17], MEDICAL: [3], PHYSICAL: [12, 20], INTERVIEW: [7] }, venue: "Kem Segenting, Port Dickson" },
  { branch: "ARMY", track: "OFFICER", title: "Army Officer Cadet Intake 2/2026", quota: 6, location: "Kem Sungai Besi, Kuala Lumpur", opensAt: "2026-09-01T08:00", closesAt: "2026-10-31T23:59", phase: "in_progress", currentStage: "MEDICAL", applicants: 14, fails: { APTITUDE: [6] }, venue: "Hospital Angkatan Tentera, Kem Sungai Besi" },
  { branch: "ARMY", track: "SPECIALIST", title: "Army Specialist Medical Officers 2026", quota: 4, location: "Kem Sungai Besi, Kuala Lumpur", opensAt: "2026-11-16T08:00", closesAt: openUntil, phase: "open", applicants: 8, venue: "Kem Sungai Besi, Kuala Lumpur" },
  { branch: "ARMY", track: "ENLISTMENT", title: "Army Enlistment Intake 1/2027 (Sabah)", quota: 30, location: "Kem Lok Kawi, Kota Kinabalu, Sabah", opensAt: "2027-02-01T08:00", closesAt: "2027-03-15T23:59", phase: "draft", applicants: 0, venue: "Kem Lok Kawi" },
  // Navy (TLDM)
  { branch: "NAVY", track: "ENLISTMENT", title: "Navy Enlistment Intake 1/2026", quota: 10, location: "Pangkalan TLDM Lumut, Perak", opensAt: "2026-04-01T08:00", closesAt: "2026-05-15T23:59", phase: "completed", applicants: 22, fails: { APTITUDE: [4], MEDICAL: [11, 18], PHYSICAL: [8], INTERVIEW: [15] }, venue: "Pangkalan TLDM Lumut" },
  { branch: "NAVY", track: "OFFICER", title: "Navy Officer Cadet Intake 2/2026", quota: 5, location: "Pangkalan TLDM Lumut, Perak", opensAt: "2026-08-03T08:00", closesAt: "2026-09-30T23:59", phase: "in_progress", currentStage: "PHYSICAL", applicants: 12, fails: { APTITUDE: [3], MEDICAL: [9] }, venue: "Padang Kawad, Pangkalan TLDM Lumut" },
  { branch: "NAVY", track: "SPECIALIST", title: "Navy Specialist Marine Engineers 2026", quota: 4, location: "Pangkalan TLDM Lumut, Perak", opensAt: "2026-11-20T08:00", closesAt: openUntil, phase: "open", applicants: 7, venue: "Pangkalan TLDM Lumut" },
  { branch: "NAVY", track: "ENLISTMENT", title: "Navy Enlistment Intake 1/2027 (Sarawak)", quota: 25, location: "Pangkalan TLDM Kuching, Sarawak", opensAt: "2027-02-08T08:00", closesAt: "2027-03-22T23:59", phase: "draft", applicants: 0, venue: "Pangkalan TLDM Kuching" },
  // Air Force (TUDM)
  { branch: "AIR_FORCE", track: "OFFICER", title: "Air Force Officer Cadet Intake 1/2026", quota: 6, location: "Pangkalan Udara Kuantan, Pahang", opensAt: "2026-02-02T08:00", closesAt: "2026-03-20T23:59", phase: "completed", applicants: 16, fails: { VERIFICATION: [10], MEDICAL: [4], PHYSICAL: [13] }, venue: "Pangkalan Udara Kuantan" },
  { branch: "AIR_FORCE", track: "ENLISTMENT", title: "Air Force Enlistment Intake 2/2026", quota: 8, location: "Pangkalan Udara Butterworth, Pulau Pinang", opensAt: "2026-07-01T08:00", closesAt: "2026-08-31T23:59", phase: "interview", applicants: 18, fails: { APTITUDE: [2, 11], MEDICAL: [7], PHYSICAL: [15], INTERVIEW: [5] }, venue: "Pangkalan Udara Butterworth" },
  { branch: "AIR_FORCE", track: "SPECIALIST", title: "Air Force Specialist Air Traffic Controllers 2026", quota: 3, location: "Pangkalan Udara Subang, Selangor", opensAt: "2026-11-23T08:00", closesAt: openUntil, phase: "open", applicants: 6, venue: "Pangkalan Udara Subang" },
  { branch: "AIR_FORCE", track: "OFFICER", title: "Air Force Officer Cadet Intake 1/2027", quota: 10, location: "Pangkalan Udara Kuantan, Pahang", opensAt: "2027-02-15T08:00", closesAt: "2027-03-31T23:59", phase: "draft", applicants: 0, venue: "Pangkalan Udara Kuantan" },
];

function inputFor(intake: ShowcaseIntake, closesAt: string): IntakeInput {
  const byTrack: Record<Track, Partial<IntakeInput>> = {
    OFFICER: { weights: { academic: 30, aptitude: 25, physical: 20, interview: 25 }, ageMin: 18, ageMax: 30, minEducation: "DEGREE", minCgpa: 2.75 },
    ENLISTMENT: { weights: { academic: 20, aptitude: 30, physical: 30, interview: 20 }, ageMin: 18, ageMax: 25, minEducation: "SPM", minCgpa: null },
    SPECIALIST: { weights: { academic: 30, aptitude: 25, physical: 15, interview: 30 }, ageMin: 21, ageMax: 35, minEducation: "DEGREE", minCgpa: 2.75 },
  };
  return intakeInput({
    title: intake.title,
    track: intake.track,
    quota: intake.quota,
    opensAt: intake.opensAt,
    closesAt,
    location: intake.location,
    aptitudePassScore: 50,
    minHeightCm: 155,
    bmiMin: 18.5,
    bmiMax: 27,
    benchmarks: {
      MALE: { maxRunSeconds: 780, minPushUps: 30, minSitUps: 30 },
      FEMALE: { maxRunSeconds: 900, minPushUps: 15, minSitUps: 25 },
    },
    ...byTrack[intake.track],
  });
}

// ---------------------------------------------------------------------------------------------------------------
// Results

interface Cohort {
  intakeId: string;
  code: string;
  recruiterId: string;
  apps: { applicationId: string; applicant: Applicant; position: number }[];
}

async function enterResult(stage: Stage, app: Cohort["apps"][number], fail: boolean): Promise<void> {
  const { applicationId, applicant } = app;
  const female = applicant.person.gender === "FEMALE";
  let result: Awaited<ReturnType<typeof enterStageResult>>;
  switch (stage) {
    case "VERIFICATION":
      result = await enterStageResult({
        applicationId,
        stage,
        outcome: fail ? "FAILED" : "PASSED",
        remark: fail ? "Academic certificate does not match the education stated." : null,
      });
      break;
    case "APTITUDE":
      result = await enterStageResult({ applicationId, stage, score: fail ? pick(34, 47) : pick(56, 94) });
      break;
    case "MEDICAL": {
      const heightCm = female ? pick(156, 170) : pick(163, 184);
      const bmi = pick(195, 255) / 10;
      const weightKg = Math.round(bmi * (heightCm / 100) ** 2 * 10) / 10;
      result = await enterStageResult({
        applicationId,
        stage,
        heightCm,
        weightKg,
        fitForService: !fail,
        doctorNote: fail ? "Visual acuity below the standard required for service." : null,
      });
      break;
    }
    case "PHYSICAL":
      result = await enterStageResult({
        applicationId,
        stage,
        ...(fail
          ? female
            ? { runSeconds: pick(930, 990), pushUps: pick(10, 14), sitUps: pick(18, 24) }
            : { runSeconds: pick(810, 870), pushUps: pick(20, 28), sitUps: pick(22, 28) }
          : female
            ? { runSeconds: pick(790, 880), pushUps: pick(17, 30), sitUps: pick(27, 42) }
            : { runSeconds: pick(650, 765), pushUps: pick(32, 58), sitUps: pick(34, 56) }),
      });
      break;
    case "INTERVIEW":
      result = await enterStageResult({
        applicationId,
        stage,
        score: fail ? pick(38, 48) : pick(12, 19) * 5,
        outcome: fail ? "FAILED" : "PASSED",
      });
      break;
  }
  if (!result.ok) throw new Error(`${stage} result failed: ${result.error}`);
}

/** The cohort still in the running at a stage. */
async function atStage(cohort: Cohort, stage: Stage) {
  const live = await prisma.application.findMany({
    where: { intakeId: cohort.intakeId, status: "IN_PROGRESS", currentStage: stage },
    select: { id: true },
  });
  const ids = new Set(live.map((row) => row.id));
  return cohort.apps.filter((app) => ids.has(app.applicationId));
}

async function schedule(cohort: Cohort, stage: Stage, on: string, time: string, venue: string): Promise<void> {
  const result = await setStageSchedule({ intakeId: cohort.intakeId, stage, scheduledOn: on, scheduledTime: time, venue });
  if (!result.ok) throw new Error(`schedule ${stage} failed: ${result.error}`);
}

async function runStage(cohort: Cohort, intake: ShowcaseIntake, stage: Stage, finalize: boolean): Promise<void> {
  const fails = new Set(intake.fails?.[stage] ?? []);
  const apps = await atStage(cohort, stage);
  // Results already decided (a resolved flag) are left as they are
  const decided = await prisma.stageResult.findMany({
    where: { applicationId: { in: apps.map((app) => app.applicationId) }, stage, outcome: { in: ["PASSED", "FAILED"] } },
    select: { applicationId: true },
  });
  const done = new Set(decided.map((row) => row.applicationId));
  for (const app of apps) if (!done.has(app.applicationId)) await enterResult(stage, app, fails.has(app.position));
  if (finalize) {
    const result = await finalizeStage({ intakeId: cohort.intakeId, stage });
    if (!result.ok) throw new Error(`finalize ${stage} failed: ${JSON.stringify(result)}`);
  }
}

/** The stage dates of a finished or running intake, spaced out after the close date. A running intake's current and
 * next stage fall in the coming weeks, so applicants see an upcoming date. */
function stageDates(intake: ShowcaseIntake): Record<Stage, string> {
  const closed = intake.closesAt.slice(0, 10);
  const dates = {
    VERIFICATION: addDays(closed, 5),
    APTITUDE: addDays(closed, 14),
    MEDICAL: addDays(closed, 24),
    PHYSICAL: addDays(closed, 33),
    INTERVIEW: addDays(closed, 42),
  };
  if (intake.phase === "in_progress" && intake.currentStage) {
    const current = STAGES.indexOf(intake.currentStage);
    STAGES.slice(current).forEach((stage, step) => {
      dates[stage] = addDays(today, 7 + step * 14);
    });
  }
  return dates;
}

const TIMES: Record<Stage, string> = { VERIFICATION: "09:00", APTITUDE: "08:30", MEDICAL: "08:00", PHYSICAL: "07:00", INTERVIEW: "09:00" };

// ---------------------------------------------------------------------------------------------------------------

it("loads the showcase intakes, applicants and applications for every branch", async () => {
  if ((await prisma.intake.count({ where: { title: INTAKES[0].title } })) > 0) {
    console.log("Showcase data already loaded; reset and re-seed the database to load it again.");
    return;
  }
  passwordHash = await bcrypt.hash(DEMO_PASSWORD, BCRYPT_ROUNDS);
  const recruiterOf: Record<Branch, string> = { ARMY: "", NAVY: "", AIR_FORCE: "" };
  for (const branch of ["ARMY", "NAVY", "AIR_FORCE"] as const) {
    const recruiter = await prisma.user.findUniqueOrThrow({ where: { email: `recruiter.${branch.toLowerCase()}@demo.atmjoin.test` } });
    recruiterOf[branch] = recruiter.id;
  }

  // The demo applicant account becomes a believable person with one application in progress
  const demoUser = await prisma.user.findUniqueOrThrow({ where: { email: "applicant@demo.atmjoin.test" }, include: { profile: true } });
  await prisma.applicantProfile.update({
    where: { id: demoUser.profile!.id },
    data: { fullName: "Aiman Hakimi bin Roslan", icNumber: "030517100155", phone: "012-345 6789", address: "No. 12, Jalan Kenanga 3, Kuantan, Pahang" },
  });
  if ((await prisma.document.count({ where: { profileId: demoUser.profile!.id } })) === 0) await addCoreDocuments(demoUser.profile!.id);

  // 1. Create every intake, open until applicants have applied
  const cohorts = new Map<string, Cohort>();
  for (const intake of INTAKES) {
    signInAs(recruiterOf[intake.branch]);
    const applying = intake.phase === "draft" ? intake.closesAt : intake.phase === "open" ? intake.closesAt : openUntil;
    const created = await createIntake(inputFor(intake, applying), { acknowledgeOverlap: true });
    if (!created.ok) throw new Error(`create ${intake.title} failed: ${JSON.stringify(created)}`);
    if (intake.phase !== "draft") expect(await publishIntake(created.intakeId)).toMatchObject({ ok: true });
    cohorts.set(intake.title, { intakeId: created.intakeId, code: created.code, recruiterId: recruiterOf[intake.branch], apps: [] });
  }

  // 2. Applicants apply
  for (const intake of INTAKES) {
    const cohort = cohorts.get(intake.title)!;
    for (let position = 0; position < intake.applicants; position += 1) {
      const applicant = await makeApplicant(intake.track);
      signInAs(applicant.userId);
      const applied = await applyToIntake(cohort.intakeId, {}, cohort.code);
      if (!applied.ok) throw new Error(`apply to ${intake.title} failed: ${applied.error}`);
      cohort.apps.push({ applicationId: applied.applicationId, applicant, position });
    }
  }
  signInAs(demoUser.id);
  const armyOfficer = cohorts.get("Army Officer Cadet Intake 2/2026")!;
  const demoApplied = await applyToIntake(armyOfficer.intakeId, {}, armyOfficer.code);
  if (!demoApplied.ok) throw new Error(`demo apply failed: ${demoApplied.error}`);
  armyOfficer.apps.push({
    applicationId: demoApplied.applicationId,
    applicant: { userId: demoUser.id, person: { fullName: "Aiman Hakimi bin Roslan", gender: "MALE", email: demoUser.email }, track: "OFFICER" },
    position: 99,
  });

  // 3. Run each intake to its phase
  for (const intake of INTAKES) {
    if (intake.phase === "draft") continue;
    const cohort = cohorts.get(intake.title)!;
    signInAs(cohort.recruiterId);
    const dates = stageDates(intake);

    if (intake.phase === "open") {
      await schedule(cohort, "VERIFICATION", addDays(intake.closesAt.slice(0, 10), 5), TIMES.VERIFICATION, intake.venue);
      // Documents of the first few checked already
      for (const app of cohort.apps.slice(0, Math.ceil(cohort.apps.length / 2))) await enterResult("VERIFICATION", app, false);
      continue;
    }

    // Close at the real close time, so Verification can be finalized
    const closed = await updateIntake(cohort.intakeId, inputFor(intake, intake.closesAt), { acknowledgeOverlap: true });
    if (!closed.ok) throw new Error(`close ${intake.title} failed: ${JSON.stringify(closed)}`);

    const lastStage: Stage = intake.phase === "in_progress" ? intake.currentStage! : "INTERVIEW";
    for (const stage of STAGES) {
      await schedule(cohort, stage, dates[stage], TIMES[stage], intake.venue);
      if (stage === lastStage) break;
    }

    for (const stage of STAGES) {
      if (stage === lastStage) break;
      // One result is flagged for review and then resolved, so the audit trail shows it
      if (stage === "VERIFICATION" && intake.phase === "completed") {
        const [first] = await atStage(cohort, "VERIFICATION");
        expect(await flagStageResult({ applicationId: first.applicationId, stage, remark: "IC copy is blurred; asked the applicant to bring the original." })).toMatchObject({ ok: true });
        expect(await enterStageResult({ applicationId: first.applicationId, stage, outcome: "PASSED", remark: "Original IC checked in person." })).toMatchObject({ ok: true });
      }
      await runStage(cohort, intake, stage, true);
      // A withdrawal before the interview stage
      if (stage === "APTITUDE" && intake.phase !== "completed") {
        const [, second] = (await atStage(cohort, "MEDICAL")).filter((app) => app.position !== 99);
        signInAs(second.applicant.userId);
        expect(await withdrawApplication(second.applicationId, cohort.code)).toMatchObject({ ok: true });
        signInAs(cohort.recruiterId);
      }
    }

    if (intake.phase === "in_progress") {
      // Part of the current stage entered, one result flagged and waiting for review
      const current = (await atStage(cohort, lastStage)).filter((app) => app.position !== 99);
      const fails = new Set(intake.fails?.[lastStage] ?? []);
      for (const app of current.slice(0, Math.ceil(current.length * 0.6))) await enterResult(lastStage, app, fails.has(app.position));
      const flagged = current[current.length - 1];
      expect(await flagStageResult({ applicationId: flagged.applicationId, stage: lastStage, remark: "Applicant reported unwell on the day; to be reassessed." })).toMatchObject({ ok: true });
      const next = STAGES[STAGES.indexOf(lastStage) + 1];
      if (next) await schedule(cohort, next, dates[next], TIMES[next], intake.venue);
      expect(await postAnnouncement({ intakeId: cohort.intakeId, title: `${lastStage === "MEDICAL" ? "Medical" : "Physical"} assessment: what to bring`, body: "Bring your IC, the printed schedule from your Applications page, sports attire and a water bottle. Arrive 30 minutes early." })).toMatchObject({ ok: true });
      continue;
    }

    // Interview results entered for everyone left
    await runStage(cohort, intake, "INTERVIEW", false);
    if (intake.phase === "interview") {
      expect(await postAnnouncement({ intakeId: cohort.intakeId, title: "Interview results", body: "Interviews are complete. Final selection will be announced on this portal soon." })).toMatchObject({ ok: true });
      continue;
    }

    // Completed: final selection confirmed, offers answered, intake marked completed
    const preview = await previewFinalSelection(cohort.intakeId, {});
    if (!preview || !preview.ok) throw new Error(`preview ${intake.title} failed`);
    expect(await finalizeInterview({ intakeId: cohort.intakeId, fingerprint: preview.fingerprint })).toMatchObject({ ok: true });

    const selected = await prisma.application.findMany({
      where: { intakeId: cohort.intakeId, status: "SELECTED" },
      orderBy: { rank: "asc" },
      select: { id: true, applicant: { select: { userId: true } } },
    });
    for (const [position, application] of selected.entries()) {
      // Most accept; one declines; the last one never answers (shown as no response once the deadline passes)
      if (position === selected.length - 1) continue;
      signInAs(application.applicant.userId);
      const response = position === 2 ? "DECLINED" : "ACCEPTED";
      expect(await respondToOffer({ applicationId: application.id, response, confirmCode: cohort.code })).toMatchObject({ ok: true });
    }
    signInAs(cohort.recruiterId);
    expect(await completeIntake(cohort.intakeId)).toMatchObject({ ok: true });
    // The offer window closed two weeks after the interview
    await prisma.application.updateMany({
      where: { intakeId: cohort.intakeId, status: "SELECTED" },
      data: { offerDeadline: new Date(`${addDays(dates.INTERVIEW, 21)}T00:00:00Z`) },
    });
  }

  // 4. Spread the application times over each intake's real open window, so the daily charts have a shape
  for (const intake of INTAKES) {
    if (intake.phase === "draft") continue;
    const cohort = cohorts.get(intake.title)!;
    const from = intake.opensAt.slice(0, 10);
    const lastDay = intake.phase === "open" ? today : intake.closesAt.slice(0, 10);
    const span = Math.max(0, Math.round((Date.parse(lastDay) - Date.parse(from)) / 86_400_000));
    // Front-loaded: more people apply in the first weeks
    const days = cohort.apps.map(() => Math.min(span, Math.floor(span * (pick(0, 100) / 100) ** 1.6))).sort((a, b) => a - b);
    for (const [position, app] of cohort.apps.entries()) {
      const day = addDays(from, days[position]);
      const time = `${String(pick(8, 22)).padStart(2, "0")}:${String(pick(0, 59)).padStart(2, "0")}`;
      await prisma.application.update({ where: { id: app.applicationId }, data: { appliedAt: fromMalaysiaDateTime(`${day}T${time}`) } });
    }
  }

  const counts = await prisma.application.groupBy({ by: ["status"], _count: true });
  console.log(JSON.stringify({ intakes: INTAKES.length, applicants: personIndex, applications: counts }));
});
