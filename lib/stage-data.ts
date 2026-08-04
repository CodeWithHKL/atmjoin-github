import type { Stage } from "@/generated/prisma/enums";
import type { Prisma } from "@/generated/prisma/client";
import type { StageApplicantFacts } from "@/lib/pipeline";

type StageDataClient = Pick<Prisma.TransactionClient, "application">;

/** Every application of the intake with its outcome for `stage` (PENDING if no row yet). */
export async function loadStageFacts(
  client: StageDataClient,
  intakeId: string,
  stage: Stage,
): Promise<StageApplicantFacts[]> {
  const rows = await client.application.findMany({
    where: { intakeId },
    select: {
      id: true,
      status: true,
      currentStage: true,
      results: { where: { stage }, select: { outcome: true } },
    },
  });
  return rows.map((row) => ({
    id: row.id,
    status: row.status,
    currentStage: row.currentStage,
    outcome: row.results[0]?.outcome ?? "PENDING",
  }));
}
