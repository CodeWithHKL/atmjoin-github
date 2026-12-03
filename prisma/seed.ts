import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient, type Branch, type RequirementItem, type Track } from "../generated/prisma/client";
import { BCRYPT_ROUNDS } from "../lib/config";
import { fromMalaysiaDateTime } from "../lib/clock";
import { nextCode } from "../lib/codes";
import { createDbAdapter } from "../lib/db-adapter";

// Fake data only. Every demo account shares this password.
const DEMO_PASSWORD = "Demo-Passw0rd!";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is not set");
const prisma = new PrismaClient({ adapter: createDbAdapter(connectionString) });

const STAGES = ["VERIFICATION", "APTITUDE", "MEDICAL", "PHYSICAL", "INTERVIEW"] as const;

interface IntakeSeed {
  branch: Branch;
  track: Track;
  title: string;
  quota: number;
  location: string;
  weights: [academic: number, aptitude: number, physical: number, interview: number];
  ageMax: number;
  /** Extra catalogue items; intakes without them show that the core profile alone is enough. */
  requirements?: { item: RequirementItem; required: boolean }[];
}

const INTAKES: IntakeSeed[] = [
  { branch: "ARMY", track: "OFFICER", title: "Army Officer Cadet Intake 2027", quota: 20, location: "Kem Sungai Besi, Kuala Lumpur", weights: [30, 25, 20, 25], ageMax: 30 },
  { branch: "ARMY", track: "ENLISTMENT", title: "Army Enlistment Drive 2027", quota: 100, location: "Kem Segenting, Port Dickson, Negeri Sembilan", weights: [20, 30, 30, 20], ageMax: 25,
    requirements: [
      { item: "DOC_SPM_CERTIFICATE", required: true },
      { item: "SPM_RESULTS", required: true },
      { item: "MARITAL_STATUS", required: true },
      { item: "NEXT_OF_KIN", required: true },
      { item: "DECLARATIONS", required: true },
      { item: "SPORTS_COCURRICULAR", required: false },
    ] },
  { branch: "ARMY", track: "SPECIALIST", title: "Army Specialist Engineers 2027", quota: 10, location: "Kem Sungai Besi, Kuala Lumpur", weights: [30, 25, 20, 25], ageMax: 35,
    requirements: [
      { item: "DOC_TRANSCRIPT", required: true },
      { item: "DOC_PROFESSIONAL_CERTIFICATE", required: false },
      { item: "FIELD_OF_STUDY", required: true },
      { item: "DECLARATIONS", required: true },
    ] },
  { branch: "NAVY", track: "OFFICER", title: "Navy Officer Cadet Intake 2027", quota: 15, location: "Pangkalan TLDM Lumut, Perak", weights: [30, 25, 20, 25], ageMax: 30,
    requirements: [
      { item: "DOC_MUET_RESULT", required: true },
      { item: "NEXT_OF_KIN", required: true },
      { item: "DECLARATIONS", required: true },
    ] },
  { branch: "NAVY", track: "ENLISTMENT", title: "Navy Enlistment Drive 2027", quota: 60, location: "Pangkalan TLDM Lumut, Perak", weights: [20, 30, 30, 20], ageMax: 25 },
  { branch: "AIR_FORCE", track: "OFFICER", title: "Air Force Officer Cadet Intake 2027", quota: 12, location: "Pangkalan Udara Kuantan, Pahang", weights: [30, 25, 20, 25], ageMax: 30 },
  { branch: "AIR_FORCE", track: "SPECIALIST", title: "Air Force Specialist Pilots 2027", quota: 8, location: "Pangkalan Udara Kuantan, Pahang", weights: [30, 25, 20, 25], ageMax: 35,
    requirements: [
      { item: "DOC_TRANSCRIPT", required: true },
      { item: "FIELD_OF_STUDY", required: true },
      { item: "DRIVING_LICENCE_CLASS", required: false },
      { item: "DECLARATIONS", required: true },
    ] },
];

async function main(): Promise<void> {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, BCRYPT_ROUNDS);

  const admin = await prisma.user.upsert({
    where: { email: "admin@demo.atmjoin.test" },
    update: {},
    create: { email: "admin@demo.atmjoin.test", passwordHash, role: "super_admin" },
  });

  // Fake names and service numbers; the DEMO prefix keeps them from looking like real ones
  const recruiterIdentity: Record<Branch, { fullName: string; serviceNumber: string }> = {
    ARMY: { fullName: "Ahmad Faizal bin Rahman", serviceNumber: "DEMO-TDM-0001" },
    NAVY: { fullName: "Nurul Aina binti Hashim", serviceNumber: "DEMO-TLDM-0001" },
    AIR_FORCE: { fullName: "Daniel Raj a/l Kumar", serviceNumber: "DEMO-TUDM-0001" },
  };
  const recruiters: Record<Branch, string> = { ARMY: "", NAVY: "", AIR_FORCE: "" };
  for (const branch of ["ARMY", "NAVY", "AIR_FORCE"] as const) {
    const user = await prisma.user.upsert({
      where: { email: `recruiter.${branch.toLowerCase()}@demo.atmjoin.test` },
      // Existing databases get the demo identity too (the migration gave them placeholders)
      update: recruiterIdentity[branch],
      create: {
        email: `recruiter.${branch.toLowerCase()}@demo.atmjoin.test`,
        ...recruiterIdentity[branch],
        passwordHash,
        role: "recruiter",
        branch,
      },
    });
    recruiters[branch] = user.id;
  }

  const demoApplicant = await prisma.user.upsert({
    where: { email: "applicant@demo.atmjoin.test" },
    update: {},
    create: {
      email: "applicant@demo.atmjoin.test",
      passwordHash,
      role: "applicant",
      profile: {
        create: {
          fullName: "Demo Applicant",
          icNumber: "000000000000",
          dateOfBirth: new Date("2003-05-17"),
          gender: "MALE",
          education: "DEGREE",
          cgpa: "3.20",
        },
      },
    },
  });

  // Saved answers, so the apply form shows pre-filling. Fake data.
  const demoProfile = await prisma.applicantProfile.findUniqueOrThrow({ where: { userId: demoApplicant.id } });
  const demoAnswers = [
    { item: "NEXT_OF_KIN", value: { name: "Demo Parent", relationship: "PARENT", phone: "012-000 0000" } },
    { item: "MARITAL_STATUS", value: { status: "SINGLE" } },
    { item: "FIELD_OF_STUDY", value: { field: "Mechanical Engineering", institution: "Demo University", graduationYear: 2025 } },
  ] as const;
  for (const answer of demoAnswers) {
    await prisma.profileAnswer.upsert({
      where: { profileId_item: { profileId: demoProfile.id, item: answer.item } },
      update: {},
      create: { profileId: demoProfile.id, item: answer.item, value: answer.value },
    });
  }

  if ((await prisma.intake.count()) > 0) {
    console.log("Intakes already seeded; adding any missing requirements only.");
    await seedRequirements();
    return;
  }

  const year = 2027;
  for (const seed of INTAKES) {
    const needsDegree = seed.track !== "ENLISTMENT";
    await prisma.$transaction(async (tx) => {
      const code = await nextCode(tx, `INT-${seed.branch}`, year);
      await tx.intake.create({
        data: {
          code,
          branch: seed.branch,
          track: seed.track,
          title: seed.title,
          quota: seed.quota,
          opensAt: fromMalaysiaDateTime("2027-01-05T00:00"),
          closesAt: fromMalaysiaDateTime("2027-03-31T23:59", "end"),
          location: seed.location,
          status: "PUBLISHED",
          createdById: recruiters[seed.branch],
          weightAcademic: seed.weights[0],
          weightAptitude: seed.weights[1],
          weightPhysical: seed.weights[2],
          weightInterview: seed.weights[3],
          ageMin: 18,
          ageMax: seed.ageMax,
          minEducation: needsDegree ? "DEGREE" : "SPM",
          minCgpa: needsDegree ? "2.50" : null,
          aptitudePassScore: 50,
          minHeightCm: 160,
          bmiMin: "18.5",
          bmiMax: "27.0",
          benchmarks: {
            create: [
              { gender: "MALE", maxRunSeconds: 780, minPushUps: 30, minSitUps: 30 },
              { gender: "FEMALE", maxRunSeconds: 900, minPushUps: 15, minSitUps: 25 },
            ],
          },
          stages: { create: STAGES.map((stage) => ({ stage })) },
        },
      });
    });
  }
  await seedRequirements();
  console.log(`Seeded ${INTAKES.length} intakes and demo accounts (admin ${admin.email}).`);
}

/** Idempotent: only intakes that have no requirements and no applications yet get the seed list. */
async function seedRequirements(): Promise<void> {
  for (const seed of INTAKES) {
    if (!seed.requirements) continue;
    const intake = await prisma.intake.findFirst({
      where: { branch: seed.branch, title: seed.title },
      select: { id: true, _count: { select: { requirements: true, applications: true } } },
    });
    if (!intake || intake._count.requirements > 0 || intake._count.applications > 0) continue;
    await prisma.intakeRequirement.createMany({
      data: seed.requirements.map((rule) => ({ intakeId: intake.id, ...rule })),
    });
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
