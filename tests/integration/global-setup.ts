import "dotenv/config";
import { execSync } from "node:child_process";
import { Client } from "pg";

// Creates the test database if needed and applies every migration to it.
export default async function setup(): Promise<void> {
  const base = process.env.DATABASE_URL;
  if (!base) throw new Error("DATABASE_URL is not set");

  const testUrl = new URL(base);
  const testName = `${testUrl.pathname.slice(1)}_test`;
  testUrl.pathname = `/${testName}`;

  const adminUrl = new URL(base);
  adminUrl.pathname = "/postgres";
  adminUrl.search = "";

  const admin = new Client({ connectionString: adminUrl.toString() });
  await admin.connect();
  const exists = await admin.query("SELECT 1 FROM pg_database WHERE datname = $1", [testName]);
  if (exists.rowCount === 0) await admin.query(`CREATE DATABASE "${testName}"`);
  await admin.end();

  execSync("npx prisma migrate deploy", {
    stdio: "ignore",
    env: { ...process.env, DATABASE_URL: testUrl.toString() },
  });
}
