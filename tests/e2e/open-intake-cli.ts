import "dotenv/config";
import { prisma } from "@/lib/db";
import { addDays, fromMalaysiaDateTime, malaysiaToday } from "@/lib/clock";
import { nextCode } from "@/lib/codes";
import type { RequirementItem } from "@/generated/prisma/enums";

const STAGES = ["VERIFICATION", "APTITUDE", "MEDICAL", "PHYSICAL", "INTERVIEW"] as const;

// Run through tsx (see open-intake.ts): the generated Prisma client is ESM, which Playwright's own loader cannot import.
// A published Army enlistment intake that is open today, created straight in the dev database because the seeded
// intakes open in the future. Titles are unique per branch, so each run gets its own.
export async function createOpenIntake(
  requirements: { item: RequirementItem; required: boolean }[] = [],
): Promise<{ id: string; code: string; title: string }> {
  const recruiter = await prisma.user.findUniqueOrThrow({
    where: { email: "recruiter.army@demo.atmjoin.test" },
  });
  const today = malaysiaToday();
  // Two tests can start in the same millisecond, so the title also carries a random part
  const title = `E2E Enlistment ${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  return prisma.$transaction(async (tx) => {
    const code = await nextCode(tx, "INT-ARMY", Number(today.slice(0, 4)));
    const intake = await tx.intake.create({
      data: {
        code,
        branch: "ARMY",
        track: "ENLISTMENT",
        title,
        quota: 5,
        opensAt: fromMalaysiaDateTime(`${addDays(today, -1)}T00:00`),
        closesAt: fromMalaysiaDateTime(`${addDays(today, 30)}T23:59`, "end"),
        location: "Port Dickson, Negeri Sembilan",
        status: "PUBLISHED",
        createdById: recruiter.id,
        weightAcademic: 20,
        weightAptitude: 30,
        weightPhysical: 30,
        weightInterview: 20,
        ageMin: 18,
        ageMax: 25,
        minEducation: "SPM",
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
        requirements: { create: requirements },
      },
    });
    return { id: intake.id, code: intake.code, title };
  });
}

// Completed intakes are not public, so a finished test leaves nothing in the public lists
export async function retireIntake(id: string): Promise<void> {
  await prisma.intake.update({ where: { id }, data: { status: "COMPLETED" } });
}

// Moves both times into the past, so the Verification stage can be finalized after applicants have applied
export async function closeIntake(id: string): Promise<void> {
  const today = malaysiaToday();
  await prisma.intake.update({
    where: { id },
    data: {
      opensAt: fromMalaysiaDateTime(`${addDays(today, -10)}T00:00`),
      closesAt: fromMalaysiaDateTime(`${addDays(today, -1)}T23:59`, "end"),
    },
  });
}

async function main(): Promise<void> {
  const [command, id] = process.argv.slice(2);
  if (command === "create") {
    console.log(JSON.stringify(await createOpenIntake()));
  } else if (command === "create-with-requirements") {
    // A file, two required answers and an optional one: enough to exercise every branch of the apply form
    console.log(
      JSON.stringify(
        await createOpenIntake([
          { item: "DOC_SPM_CERTIFICATE", required: true },
          { item: "MARITAL_STATUS", required: true },
          { item: "DECLARATIONS", required: true },
          { item: "NEXT_OF_KIN", required: false },
        ]),
      ),
    );
  } else if (command === "close" && id) {
    await closeIntake(id);
  } else if (command === "retire" && id) {
    await retireIntake(id);
  } else {
    throw new Error("Usage: create | create-with-requirements | close <id> | retire <id>");
  }
  await prisma.$disconnect();
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
