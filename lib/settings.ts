import type { Prisma } from "@/generated/prisma/client";
import { MAX_ACTIVE_APPLICATIONS } from "@/lib/config";

type SettingsClient = Pick<Prisma.TransactionClient, "systemSetting">;

export const APPLICATION_CAP_KEY = "application_cap";
export const APPLICATION_CAP_RANGE = { min: 1, max: 10 } as const;

/** The stored cap, or the PROPOSED default from config until a super admin sets one. */
export async function getApplicationCap(client: SettingsClient): Promise<number> {
  const row = await client.systemSetting.findUnique({ where: { key: APPLICATION_CAP_KEY }, select: { intValue: true } });
  return row?.intValue ?? MAX_ACTIVE_APPLICATIONS;
}
