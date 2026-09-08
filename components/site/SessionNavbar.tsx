import { connection } from "next/server";
import { getCurrentUser } from "@/lib/auth/authz";
import { SiteNavbar } from "./SiteNavbar";

// The role comes from the database on every request, never from the token. Saying so up front (connection) keeps
// the session code, which uses random values, out of the prerendered shell.
export async function SessionNavbar() {
  await connection();
  const user = await getCurrentUser();
  return <SiteNavbar role={user?.role ?? null} branch={user?.branch ?? null} />;
}
