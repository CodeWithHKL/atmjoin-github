import { PrismaPg } from "@prisma/adapter-pg";

/**
 * The driver adapter for every Prisma client (the app and the seed). The session runs in UTC because the adapter
 * sends times without a time zone: on a server set to Malaysia time, a timestamptz column would otherwise be stored
 * 8 hours early. Pages always convert to Malaysia time themselves (lib/clock).
 */
export function createDbAdapter(connectionString: string): PrismaPg {
  return new PrismaPg({ connectionString, options: "-c TimeZone=UTC" });
}
