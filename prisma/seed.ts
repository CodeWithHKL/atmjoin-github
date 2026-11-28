import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient, type Branch, type Track } from "../generated/prisma/client";
import { BCRYPT_ROUNDS } from "../lib/config";
import { fromMalaysiaDateTime } from "../lib/clock";
import { nextCode } from "../lib/codes";

// Fake data only. Every demo account shares this password.
const DEMO_PASSWORD = "Demo-Passw0rd!";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

const STAGES = ["VERIFICATION", "APTITUDE", "MEDICAL", "PHYSICAL", "INTERVIEW"] as const;

interface IntakeSeed {
  branch: Branch;
  track: Track;
  title: string;
  quota: number;
  location: string;
  weights: [academic: number, aptitude: number, physical: number, interview: number];
  ageMax: number;
}

const INTAKES: IntakeSeed[] = [
  { branch: "ARMY", track: "OFFICER", title: "Army Officer Cadet Intake 2027", quota: 20, location: "Kem Sungai Besi, Kuala Lumpur", weights: [30, 25, 20, 25], ageMax: 30 },
  { branch: "ARMY", track: "ENLISTMENT", title: "Army Enlistment Drive 2027", quota: 100, location: "Kem Segenting, Port Dickson, Negeri Sembilan", weights: [20, 30, 30, 20], ageMax: 25 },
  { branch: "ARMY", track: "SPECIALIST", title: "Army Specialist Engineers 2027", quota: 10, location: "Kem Sungai Besi, Kuala Lumpur", weights: [30, 25, 20, 25], ageMax: 35 },
  { branch: "NAVY", track: "OFFICER", title: "Navy Officer Cadet Intake 2027", quota: 15, location: "Pangkalan TLDM Lumut, Perak", weights: [30, 25, 20, 25], ageMax: 30 },
  { branch: "NAVY", track: "ENLISTMENT", title: "Navy Enlistment Drive 2027", quota: 60, location: "Pangkalan TLDM Lumut, Perak", weights: [20, 30, 30, 20], ageMax: 25 },
  { branch: "AIR_FORCE", track: "OFFICER", title: "Air Force Officer Cadet Intake 2027", quota: 12, location: "Pangkalan Udara Kuantan, Pahang", weights: [30, 25, 20, 25], ageMax: 30 },
  { branch: "AIR_FORCE", track: "SPECIALIST", title: "Air Force Specialist Pilots 2027", quota: 8, location: "Pangkalan Udara Kuantan, Pahang", weights: [30, 25, 20, 25], ageMax: 35 },
];

async function main(): Promise<void> {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, BCRYPT_ROUNDS);

  const admin = await prisma.user.upsert({
    where: { email: "admin@demo.atmjoin.test" },
    update: {},
    create: { email: "admin@demo.atmjoin.test", passwordHash, role: "super_admin" },
  });

  const recruiters: Record<Branch, string> = { ARMY: "", NAVY: "", AIR_FORCE: "" };
  for (const branch of ["ARMY", "NAVY", "AIR_FORCE"] as const) {
    const user = await prisma.user.upsert({
      where: { email: `recruiter.${branch.toLowerCase()}@demo.atmjoin.test` },
      update: {},
      create: {
        email: `recruiter.${branch.toLowerCase()}@demo.atmjoin.test`,
        passwordHash,
        role: "recruiter",
        branch,
      },
    });
    recruiters[branch] = user.id;
  }

  await prisma.user.upsert({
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

  if ((await prisma.intake.count()) > 0) {
    console.log("Intakes already seeded; skipping.");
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
  console.log(`Seeded ${INTAKES.length} intakes and demo accounts (admin ${admin.email}).`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
