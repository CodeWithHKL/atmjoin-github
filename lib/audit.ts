import type { Prisma, Role } from "@/generated/prisma/client";

type AuditClient = Pick<Prisma.TransactionClient, "auditLog">;

export interface AuditEntryInput {
  actorId: string | null;
  actorRole: Role | null;
  action: string;
  entityType: string;
  entityId: string;
  /** Names of fields changed. Never values. */
  changedFields?: string[];
  remark?: string;
}

// Takes the caller's transaction client so the entry commits atomically with the write.
export async function writeAudit(client: AuditClient, entry: AuditEntryInput): Promise<void> {
  await client.auditLog.create({
    data: {
      actorId: entry.actorId,
      actorRole: entry.actorRole,
      action: entry.action,
      entityType: entry.entityType,
      entityId: entry.entityId,
      changedFields: entry.changedFields ?? [],
      remark: entry.remark,
    },
  });
}
