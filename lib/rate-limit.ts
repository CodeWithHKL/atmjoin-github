import { LOGIN_RATE_LIMIT } from "@/lib/config";
import { prisma } from "@/lib/db";

export async function isLoginBlocked(emailKey: string): Promise<boolean> {
  const since = new Date(Date.now() - LOGIN_RATE_LIMIT.windowMinutes * 60_000);
  const failures = await prisma.loginAttempt.count({
    where: { key: emailKey, success: false, at: { gte: since } },
  });
  return failures >= LOGIN_RATE_LIMIT.maxFailures;
}

export async function recordLoginAttempt(emailKey: string, success: boolean): Promise<void> {
  await prisma.loginAttempt.create({ data: { key: emailKey, success } });
}
