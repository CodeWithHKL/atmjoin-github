import { getCurrentUser } from "@/lib/auth/authz";
import { SiteNavbar } from "./SiteNavbar";

// The role comes from the database on every request, never from the token
export async function SessionNavbar() {
  const user = await getCurrentUser();
  return <SiteNavbar role={user?.role ?? null} branch={user?.branch ?? null} />;
}
