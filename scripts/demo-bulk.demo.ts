import bcrypt from "bcryptjs";
import { expect, it } from "vitest";
import { applyToIntake } from "@/app/actions/application";
import { createIntake, publishIntake, updateIntake } from "@/app/actions/intake";
import { respondToOffer } from "@/app/actions/selection";
import { enterStageResult, finalizeStage } from "@/app/actions/stage";
import { addDays, malaysiaToday } from "@/lib/clock";
import { BCRYPT_ROUNDS } from "@/lib/config";
import { prisma } from "@/lib/db";
import { newStorageKey, saveFile } from "@/lib/storage";
import { intakeInput, signInAs } from "../tests/integration/helpers";

// Fake data only. One large cohort for trying final selection: quota 100, 150 applicants,
// everything finalized up to Interview, interview scores entered, selection left to the recruiter.
const TITLE = "Army Enlistment Bulk Selection Test";
const QUOTA = 100;
const APPLICANTS = 150;
const DEMO_PASSWORD = "Demo-Passw0rd!";

const PLACEHOLDER_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
  "base64",
);

const GIVEN = ["Muhammad", "Ahmad", "Mohd", "Amirul", "Hairul", "Syafiq", "Firdaus", "Haziq", "Danish", "Irfan"];
const FATHER = ["Rahman", "Ismail", "Hassan", "Omar", "Abdullah", "Yusof", "Salleh", "Karim", "Zakaria", "Daud", "Aziz", "Latif", "Razak"];

// Small deterministic generator so a rerun on a fresh database gives the same cohort
function rng(seed: number) {
  let state = seed;
  return (min: number, max: number) => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return min + Math.floor((state / 4294967296) * (max - min + 1));
  };
}

it("loads the bulk interview-stage intake", async () => {
  if ((await prisma.intake.count({ where: { title: TITLE } })) > 0) return;
  const recruiter = await prisma.user.findUniqueOrThrow({ where: { email: "recruiter.army@demo.atmjoin.test" } });
  const pick = rng(42);
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, BCRYPT_ROUNDS);

  const userIds: string[] = [];
  for (let index = 1; index <= APPLICANTS; index += 1) {
    const user = await prisma.user.create({
      data: {
        email: `bulk${String(index).padStart(3, "0")}@demo.atmjoin.test`,
        passwordHash,
        role: "applicant",
        profile: {
          create: {
            fullName: `${GIVEN[index % GIVEN.length]} Bulk${index} bin ${FATHER[index % FATHER.length]}`,
            icNumber: `97${String(index).padStart(10, "0")}`,
            dateOfBirth: new Date(`200${3 + (index % 5)}-0${1 + (index % 9)}-1${index % 9}`),
            gender: "MALE",
            education: "SPM",
            cgpa: null,
          },
        },
      },
      include: { profile: true },
    });
    for (const kind of ["IC_COPY", "ACADEMIC_CERTIFICATE", "PHOTO"] as const) {
      const storagePath = newStorageKey();
      await saveFile(storagePath, PLACEHOLDER_PNG);
      await prisma.document.create({
        data: {
          profileId: user.profile!.id,
          kind,
          fileName: `${kind.toLowerCase()}-placeholder.png`,
          storagePath,
          contentType: "image/png",
          sizeBytes: PLACEHOLDER_PNG.length,
        },
      });
    }
    userIds.push(user.id);
  }

  const today = malaysiaToday();
  const input = (closesAt: string) =>
    intakeInput({
      title: TITLE,
      track: "ENLISTMENT",
      quota: QUOTA,
      opensAt: `${addDays(today, -30)}T00:00`,
      closesAt,
      location: "Kem Segenting, Port Dickson, Negeri Sembilan",
      weights: { academic: 20, aptitude: 30, physical: 30, interview: 20 },
      ageMin: 18,
      ageMax: 25,
      minEducation: "SPM",
      minCgpa: null,
    });

  signInAs(recruiter.id);
  const created = await createIntake(input(`${addDays(today, 10)}T23:59`), { acknowledgeOverlap: true });
  if (!created.ok) throw new Error("create failed");
  expect(await publishIntake(created.intakeId)).toMatchObject({ ok: true });

  const apps: string[] = [];
  for (const userId of userIds) {
    signInAs(userId);
    const applied = await applyToIntake(created.intakeId, {}, created.code);
    if (!applied.ok) throw new Error(`apply failed: ${applied.error}`);
    apps.push(applied.applicationId);
  }

  // Verification can only be finalized after close time
  signInAs(recruiter.id);
  const closed = await updateIntake(created.intakeId, input(`${addDays(today, -1)}T23:59`), { acknowledgeOverlap: true });
  if (!closed.ok) throw new Error("close failed");
  const intakeId = created.intakeId;

  // Drop-outs: 4 fail aptitude, 3 fail medical, 3 fail physical, 5 fail interview => 135 passers for 100 places
  const failAptitude = new Set([3, 40, 77, 120]);
  const failMedical = new Set([8, 55, 101]);
  const failPhysical = new Set([15, 66, 133]);
  const failInterview = new Set([5, 25, 70, 99, 140]);
  let alive = apps.map((applicationId, index) => ({ applicationId, index }));

  for (const { applicationId } of alive) await enterStageResult({ applicationId, stage: "VERIFICATION", outcome: "PASSED" });
  expect(await finalizeStage({ intakeId, stage: "VERIFICATION" })).toMatchObject({ ok: true });

  for (const { applicationId, index } of alive) {
    await enterStageResult({ applicationId, stage: "APTITUDE", score: failAptitude.has(index) ? 40 : pick(55, 98) });
  }
  expect(await finalizeStage({ intakeId, stage: "APTITUDE" })).toMatchObject({ ok: true });
  alive = alive.filter(({ index }) => !failAptitude.has(index));

  for (const { applicationId, index } of alive) {
    await enterStageResult({
      applicationId,
      stage: "MEDICAL",
      heightCm: failMedical.has(index) ? 155 : pick(163, 185),
      weightKg: 66,
      fitForService: true,
    });
  }
  expect(await finalizeStage({ intakeId, stage: "MEDICAL" })).toMatchObject({ ok: true });
  alive = alive.filter(({ index }) => !failMedical.has(index));

  for (const { applicationId, index } of alive) {
    await enterStageResult({
      applicationId,
      stage: "PHYSICAL",
      ...(failPhysical.has(index)
        ? { runSeconds: 900, pushUps: 10, sitUps: 12 }
        : { runSeconds: pick(640, 770), pushUps: pick(36, 60), sitUps: pick(38, 60) }),
    });
  }
  expect(await finalizeStage({ intakeId, stage: "PHYSICAL" })).toMatchObject({ ok: true });
  alive = alive.filter(({ index }) => !failPhysical.has(index));

  // Interview scores are entered; finalizing (and so final selection) is left to the recruiter. Coarse scores make ties.
  for (const { applicationId, index } of alive) {
    const failed = failInterview.has(index);
    await enterStageResult({
      applicationId,
      stage: "INTERVIEW",
      score: failed ? 45 : pick(11, 20) * 5,
      outcome: failed ? "FAILED" : "PASSED",
    });
  }
  console.log(JSON.stringify({ bulkIntake: intakeId, atInterview: alive.length }));
});

// Run after the recruiter confirmed final selection: 80 of the 100 selected accept, 20 (every fifth) decline.
it("answers the offers of the bulk intake", async () => {
  const intake = await prisma.intake.findFirstOrThrow({ where: { title: TITLE } });
  const selected = await prisma.application.findMany({
    where: { intakeId: intake.id, status: "SELECTED", offerResponse: "PENDING" },
    orderBy: { orderNo: "asc" },
    select: { id: true, applicant: { select: { userId: true } } },
  });
  if (selected.length === 0) return;
  let accepted = 0;
  let declined = 0;
  for (const [position, application] of selected.entries()) {
    signInAs(application.applicant.userId);
    const response = position % 5 === 4 ? "DECLINED" : "ACCEPTED";
    const result = await respondToOffer({ applicationId: application.id, response, confirmCode: intake.code });
    if (!result.ok) throw new Error(`offer failed: ${result.error}`);
    if (response === "ACCEPTED") accepted += 1;
    else declined += 1;
  }
  expect({ accepted, declined }).toEqual({ accepted: 80, declined: 20 });
});
