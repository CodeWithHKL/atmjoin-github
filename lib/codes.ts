import type { Prisma } from "@/generated/prisma/client";

type CounterClient = Pick<Prisma.TransactionClient, "codeCounter">;

// System-generated codes such as INT-ARMY-2026-0007; never typed by users.
// The upsert increments atomically, so concurrent callers never get the same number.
export async function nextCode(client: CounterClient, prefix: string, year: number): Promise<string> {
  const key = `${prefix}-${year}`;
  const counter = await client.codeCounter.upsert({
    where: { key },
    create: { key, value: 1 },
    update: { value: { increment: 1 } },
  });
  return `${key}-${String(counter.value).padStart(4, "0")}`;
}

/** Reserves `count` consecutive codes with one atomic increment (bulk operations). */
export async function nextCodes(
  client: CounterClient,
  prefix: string,
  year: number,
  count: number,
): Promise<string[]> {
  if (count <= 0) return [];
  const key = `${prefix}-${year}`;
  const counter = await client.codeCounter.upsert({
    where: { key },
    create: { key, value: count },
    update: { value: { increment: count } },
  });
  return Array.from({ length: count }, (_, index) => {
    const value = counter.value - count + 1 + index;
    return `${key}-${String(value).padStart(4, "0")}`;
  });
}
