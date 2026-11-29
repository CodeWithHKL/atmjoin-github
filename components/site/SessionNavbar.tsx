import { connection } from "next/server";
import { getCurrentUser } from "@/lib/auth/authz";
import { prisma } from "@/lib/db";
import { SiteNavbar, type NavbarVariant } from "./SiteNavbar";

// The role comes from the database on every request, never from the token. Saying so up front (connection) keeps
// the session code, which uses random values, out of the prerendered shell.
export async function SessionNavbar({ variant }: { variant: NavbarVariant }) {
  await connection();
  const user = await getCurrentUser();
  // Staff pages name the signed-in account in the account menu
  const email =
    variant === "staff" && user && user.role !== "applicant"
      ? ((await prisma.user.findUnique({ where: { id: user.id }, select: { email: true } }))
          ?.email ?? null)
      : null;
  return (
    <SiteNavbar
      role={user?.role ?? null}
      branch={user?.branch ?? null}
      email={email}
      variant={variant}
    />
  );
}
