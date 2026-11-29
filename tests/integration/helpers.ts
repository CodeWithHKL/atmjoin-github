import { applyToIntake, withdrawApplication } from "@/app/actions/application";
import { respondToOffer } from "@/app/actions/selection";
import { prisma } from "@/lib/db";
import type { Branch } from "@/generated/prisma/client";
import type { IntakeInput } from "@/lib/validation/intake";

const state = globalThis as unknown as { __testSessionUserId?: string | null };

export function signInAs(userId: string | null): void {
  state.__testSessionUserId = userId;
}

export async function resetDatabase(): Promise<void> {
  const tables = await prisma.$queryRaw<{ tablename: string }[]>`
    SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;
  const names = tables.map((table) => `"${table.tablename}"`).join(", ");
  // TRUNCATE is not caught by the audit trigger, which only blocks row UPDATE and DELETE.
  await prisma.$executeRawUnsafe(`TRUNCATE ${names} RESTART IDENTITY CASCADE`);
  signInAs(null);
}

export async function createRecruiter(branch: Branch, tag = branch.toLowerCase()) {
  return prisma.user.create({
    data: {
      email: `${tag}@test.local`,
      fullName: `Recruiter ${tag}`,
      serviceNumber: `TEST-${tag.toUpperCase().replace(/[^A-Z0-9]/g, "")}`,
      passwordHash: "x",
      role: "recruiter",
      branch,
    },
  });
}

export async function createApplicant(
  tag: string,
  overrides: {
    dateOfBirth?: string;
    cgpa?: string | null;
    education?: "SPM" | "DIPLOMA" | "DEGREE";
    gender?: "MALE" | "FEMALE";
    /**
     * Give the applicant the three core documents applying requires (rows only; no file on disk).
     * Tests about uploading itself pass false and upload real files.
     */
    documents?: boolean;
  } = {},
) {
  const coreDocuments =
    overrides.documents === false
      ? undefined
      : {
          create: (["IC_COPY", "ACADEMIC_CERTIFICATE", "PHOTO"] as const).map((kind) => ({
            kind,
            fileName: `${kind.toLowerCase()}.png`,
            storagePath: `test-no-file-${tag}-${kind}`,
            contentType: "image/png",
            sizeBytes: 1,
          })),
        };
  return prisma.user.create({
    data: {
      email: `${tag}@test.local`,
      passwordHash: "x",
      role: "applicant",
      profile: {
        create: {
          fullName: `Applicant ${tag}`,
          icNumber: String(Math.floor(Math.random() * 1e12)).padStart(12, "0"),
          dateOfBirth: new Date(overrides.dateOfBirth ?? "2003-06-15"),
          gender: overrides.gender ?? "MALE",
          education: overrides.education ?? "DEGREE",
          cgpa: overrides.cgpa === undefined ? "3.20" : overrides.cgpa,
          documents: coreDocuments,
        },
      },
    },
    include: { profile: true },
  });
}

export function intakeInput(overrides: Partial<IntakeInput> = {}): IntakeInput {
  return {
    title: "Army Officer Cadet Intake",
    track: "OFFICER",
    quota: 10,
    opensAt: "2000-01-01T00:00",
    closesAt: "2099-12-31T23:59",
    location: "Kuala Lumpur",
    weights: { academic: 30, aptitude: 25, physical: 20, interview: 25 },
    ageMin: 18,
    ageMax: 40,
    minEducation: "DEGREE",
    minCgpa: 2.5,
    aptitudePassScore: 50,
    minHeightCm: 160,
    bmiMin: 18.5,
    bmiMax: 27,
    benchmarks: {
      MALE: { maxRunSeconds: 780, minPushUps: 30, minSitUps: 30 },
      FEMALE: { maxRunSeconds: 900, minPushUps: 15, minSitUps: 25 },
    },
    ...overrides,
  };
}

export async function createSuperAdmin(tag = "admin") {
  return prisma.user.create({
    data: { email: `${tag}@test.local`, passwordHash: "x", role: "super_admin" },
  });
}

/** Applies the way the UI does: with the intake's own code as the typed confirmation. */
export async function applyConfirmed(intakeId: string, answers: unknown = {}) {
  const intake = await prisma.intake.findUnique({
    where: { id: intakeId },
    select: { code: true },
  });
  return applyToIntake(intakeId, answers, intake?.code ?? "");
}

/** Withdraws the way the UI does: with the intake's own code as the typed confirmation. */
export async function withdrawConfirmed(applicationId: string) {
  const application = await prisma.application.findUnique({
    where: { id: applicationId },
    select: { intake: { select: { code: true } } },
  });
  return withdrawApplication(applicationId, application?.intake.code ?? "");
}

/** Answers an offer the way the UI does: with the intake's own code as the confirmation. */
export async function respondConfirmed(applicationId: string, response: "ACCEPTED" | "DECLINED") {
  const application = await prisma.application.findUnique({
    where: { id: applicationId },
    select: { intake: { select: { code: true } } },
  });
  return respondToOffer({ applicationId, response, confirmCode: application?.intake.code ?? "" });
}
