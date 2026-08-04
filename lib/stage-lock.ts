import type { Prisma } from "@/generated/prisma/client";

type Tx = Prisma.TransactionClient;

/**
 * Row-locks one intake stage for the rest of the transaction. Result entry takes a shared
 * lock and finalize an exclusive one, so a finalize waits for in-flight entries and an
 * entry that arrives during or after a finalize sees the stage as finalized.
 */
export async function lockStage(tx: Tx, intakeId: string, stage: string, mode: "SHARE" | "UPDATE") {
  const sql =
    mode === "SHARE"
      ? tx.$queryRaw<{ finalizedAt: Date | null }[]>`
          SELECT "finalizedAt" FROM "IntakeStage" WHERE "intakeId" = ${intakeId} AND stage = ${stage}::"Stage" FOR SHARE`
      : tx.$queryRaw<{ finalizedAt: Date | null }[]>`
          SELECT "finalizedAt" FROM "IntakeStage" WHERE "intakeId" = ${intakeId} AND stage = ${stage}::"Stage" FOR UPDATE`;
  const rows = await sql;
  return rows[0] ?? null;
}
