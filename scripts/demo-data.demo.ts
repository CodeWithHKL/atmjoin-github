import bcrypt from "bcryptjs";
import { expect, it } from "vitest";
import { applyToIntake } from "@/app/actions/application";
import { createIntake, publishIntake, updateIntake } from "@/app/actions/intake";
import { enterStageResult, finalizeStage, flagStageResult } from "@/app/actions/stage";
import { addDays, malaysiaToday } from "@/lib/clock";
import { BCRYPT_ROUNDS } from "@/lib/config";
import { prisma } from "@/lib/db";
import { newStorageKey, saveFile } from "@/lib/storage";
import { intakeInput, signInAs } from "../tests/integration/helpers";

// Fake data only. Same password as the seeded demo accounts.
const DEMO_PASSWORD = "Demo-Passw0rd!";

// DEMO_SET=2 loads a spare copy with its own titles and accounts, for retaking a recording after the
// irreversible steps (final selection, finalizing Verification) were used up. Set 1 is the default.
const DEMO_SETS = {
  "1": {
    liveEmail: "live.applicant@demo.atmjoin.test",
    liveName: "Aiman Hakimi bin Razak",
    emailPrefix: "demo.a",
    icOffset: 0,
    nameShift: 0,
    interviewTitle: "Army Enlistment Drive Nov 2026",
    verificationTitle: "Army Enlistment Drive Dec 2026",
  },
  "2": {
    liveEmail: "live.applicant2@demo.atmjoin.test",
    liveName: "Irfan Danish bin Azmi",
    emailPrefix: "demo.b",
    icOffset: 100,
    nameShift: 7,
    interviewTitle: "Army Enlistment Drive Jan 2027",
    verificationTitle: "Army Enlistment Drive Feb 2027",
  },
} as const;
const setKey = process.env.DEMO_SET === "2" ? "2" : "1";
const SET = DEMO_SETS[setKey];
const LIVE_APPLICANT = SET.liveEmail;
const INTERVIEW_TITLE = SET.interviewTitle;
const VERIFICATION_TITLE = SET.verificationTitle;

const NAMES = [
  "Muhammad Hafiz bin Rahman",
  "Nurul Aina binti Ismail",
  "Ahmad Zulkifli bin Hassan",
  "Siti Nur Aisyah binti Omar",
  "Muhammad Syafiq bin Abdullah",
  "Farah Nabilah binti Yusof",
  "Hairul Anuar bin Salleh",
  "Nur Izzati binti Karim",
  "Mohd Firdaus bin Zakaria",
  "Tan Wei Jie",
  "Rajesh a/l Kumar",
  "Nurul Huda binti Aziz",
  "Amirul Hakim bin Daud",
  "Siti Hajar binti Latif",
];

// Set 2 starts further along the list, so the same names do not appear in the same rows
function demoName(index: number): string {
  return NAMES[(index - 2 + SET.nameShift) % NAMES.length];
}

// A 1x1 PNG placeholder: applying needs the three core documents
const PLACEHOLDER_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
  "base64",
);

async function giveCoreDocuments(profileId: string) {
  for (const kind of ["IC_COPY", "ACADEMIC_CERTIFICATE", "PHOTO"] as const) {
    if (await prisma.document.findFirst({ where: { profileId, kind, supersededAt: null } })) continue;
    const storagePath = newStorageKey();
    await saveFile(storagePath, PLACEHOLDER_PNG);
    await prisma.document.create({
      data: {
        profileId,
        kind,
        fileName: `${kind.toLowerCase()}-placeholder.png`,
        storagePath,
        contentType: "image/png",
        sizeBytes: PLACEHOLDER_PNG.length,
      },
    });
  }
}

async function createDemoApplicant(email: string, fullName: string, index: number, gender: "MALE" | "FEMALE" = "MALE") {
  const user = await findOrCreateDemoApplicant(email, fullName, index, gender);
  const profile = await prisma.applicantProfile.findUniqueOrThrow({ where: { userId: user.id } });
  await giveCoreDocuments(profile.id);
  return user;
}

async function findOrCreateDemoApplicant(email: string, fullName: string, index: number, gender: "MALE" | "FEMALE") {
  // Reuse on a rerun, so a half-finished load can be completed
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return existing;
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, BCRYPT_ROUNDS);
  return prisma.user.create({
    data: {
      email,
      passwordHash,
      role: "applicant",
      profile: {
        create: {
          fullName,
          icNumber: `98${String(index + SET.icOffset).padStart(10, "0")}`,
          dateOfBirth: new Date(`200${3 + (index % 3)}-0${1 + (index % 9)}-1${index % 9}`),
          gender,
          education: "SPM",
          cgpa: null,
        },
      },
    },
  });
}

function enlistmentInput(title: string, quota: number, closesAt: string) {
  const today = malaysiaToday();
  return intakeInput({
    title,
    track: "ENLISTMENT",
    quota,
    opensAt: `${addDays(today, -30)}T00:00`,
    closesAt,
    location: "Kem Segenting, Port Dickson, Negeri Sembilan",
    weights: { academic: 20, aptitude: 30, physical: 30, interview: 20 },
    ageMin: 18,
    ageMax: 25,
    minEducation: "SPM",
    minCgpa: null,
  });
}

async function openAndFillIntake(recruiterId: string, title: string, quota: number, applicantIds: string[]) {
  const today = malaysiaToday();
  signInAs(recruiterId);
  const created = await createIntake(enlistmentInput(title, quota, `${addDays(today, 10)}T23:59`), {
    acknowledgeOverlap: true,
  });
  if (!created.ok) throw new Error(`create ${title} failed`);
  expect(await publishIntake(created.intakeId)).toMatchObject({ ok: true });

  const applicationIds: string[] = [];
  for (const userId of applicantIds) {
    signInAs(userId);
    const applied = await applyToIntake(created.intakeId, {}, created.code);
    if (!applied.ok) throw new Error(`apply failed: ${applied.error}`);
    applicationIds.push(applied.applicationId);
  }

  // Verification can only be finalized after the close time, so close yesterday (only the close time changes)
  signInAs(recruiterId);
  const closed = await updateIntake(created.intakeId, enlistmentInput(title, quota, `${addDays(today, -1)}T23:59`), {
    acknowledgeOverlap: true,
  });
  if (!closed.ok) throw new Error(`close ${title} failed`);
  return { intakeId: created.intakeId, applicationIds };
}

async function intakeExists(title: string): Promise<boolean> {
  return (await prisma.intake.count({ where: { title } })) > 0;
}

it("loads the interview-stage intake", async () => {
  if (await intakeExists(INTERVIEW_TITLE)) return;
  const recruiter = await prisma.user.findUniqueOrThrow({ where: { email: "recruiter.army@demo.atmjoin.test" } });

  // Intake 1: nine applicants, four stages finalized, interview results entered, selection still to confirm
  const live = await createDemoApplicant(LIVE_APPLICANT, SET.liveName, 1);
  const interviewApplicants = [live.id];
  for (let index = 2; index <= 9; index += 1) {
    const user = await createDemoApplicant(
      `${SET.emailPrefix}${index}@demo.atmjoin.test`,
      demoName(index),
      index,
      index === 3 || index === 6 ? "FEMALE" : "MALE",
    );
    interviewApplicants.push(user.id);
  }
  const first = await openAndFillIntake(recruiter.id, INTERVIEW_TITLE, 3, interviewApplicants);
  signInAs(recruiter.id);
  const apps = first.applicationIds;
  const intakeId = first.intakeId;

  for (const applicationId of apps) await enterStageResult({ applicationId, stage: "VERIFICATION", outcome: "PASSED" });
  expect(await finalizeStage({ intakeId, stage: "VERIFICATION" })).toMatchObject({ ok: true });

  // Applicant 8 fails aptitude (pass score 50)
  const aptitude = [92, 85, 88, 78, 81, 74, 70, 40, 66];
  for (const [index, applicationId] of apps.entries()) {
    await enterStageResult({ applicationId, stage: "APTITUDE", score: aptitude[index] });
  }
  expect(await finalizeStage({ intakeId, stage: "APTITUDE" })).toMatchObject({ ok: true, rejected: 1 });

  // Applicant 9 is under the minimum height
  const heights = [174, 168, 165, 172, 170, 163, 169, 171, 155];
  for (const [index, applicationId] of apps.entries()) {
    if (index === 7) continue;
    await enterStageResult({ applicationId, stage: "MEDICAL", heightCm: heights[index], weightKg: 66, fitForService: true });
  }
  expect(await finalizeStage({ intakeId, stage: "MEDICAL" })).toMatchObject({ ok: true, rejected: 1 });

  const physical = [
    { runSeconds: 640, pushUps: 55, sitUps: 52 },
    { runSeconds: 840, pushUps: 24, sitUps: 30 },
    { runSeconds: 700, pushUps: 45, sitUps: 44 },
    { runSeconds: 690, pushUps: 48, sitUps: 46 },
    { runSeconds: 735, pushUps: 40, sitUps: 41 },
    { runSeconds: 860, pushUps: 20, sitUps: 28 },
    { runSeconds: 770, pushUps: 33, sitUps: 35 },
  ];
  const stillIn = apps.slice(0, 7);
  for (const [index, applicationId] of stillIn.entries()) {
    await enterStageResult({ applicationId, stage: "PHYSICAL", ...physical[index] });
  }
  expect(await finalizeStage({ intakeId, stage: "PHYSICAL" })).toMatchObject({ ok: true });

  // Applicant 7 fails the interview; the rest are spread so the ranking has visible gaps
  const interview = [90, 78, 86, 72, 80, 84, 55];
  for (const [index, applicationId] of stillIn.entries()) {
    await enterStageResult({
      applicationId,
      stage: "INTERVIEW",
      score: interview[index],
      outcome: index === 6 ? "FAILED" : "PASSED",
    });
  }

  console.log(JSON.stringify({ interviewIntake: intakeId }));
});

it("loads the verification-stage intake", async () => {
  if (await intakeExists(VERIFICATION_TITLE)) return;
  const recruiter = await prisma.user.findUniqueOrThrow({ where: { email: "recruiter.army@demo.atmjoin.test" } });

  // Intake 2: closed, Verification half done: two passed, one flagged for review, three untouched
  const verificationApplicants: string[] = [];
  for (let index = 10; index <= 15; index += 1) {
    const user = await createDemoApplicant(
      `${SET.emailPrefix}${index}@demo.atmjoin.test`,
      demoName(index),
      index,
      index === 12 ? "FEMALE" : "MALE",
    );
    verificationApplicants.push(user.id);
  }
  const second = await openAndFillIntake(recruiter.id, VERIFICATION_TITLE, 5, verificationApplicants);
  signInAs(recruiter.id);
  await enterStageResult({ applicationId: second.applicationIds[0], stage: "VERIFICATION", outcome: "PASSED" });
  await enterStageResult({ applicationId: second.applicationIds[1], stage: "VERIFICATION", outcome: "PASSED" });
  expect(
    await flagStageResult({
      applicationId: second.applicationIds[2],
      stage: "VERIFICATION",
      remark: "Certificate image unclear; check the original.",
    }),
  ).toMatchObject({ ok: true });

  console.log(JSON.stringify({ verificationIntake: second.intakeId }));
});
