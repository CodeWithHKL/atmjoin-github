import { connection } from "next/server";
import { getCurrentUser } from "@/lib/auth/authz";
import { prisma } from "@/lib/db";
import { SiteNavbar, type NavbarVariant } from "./SiteNavbar";

// The role comes from the database on every request, never from the token. Saying so up front (connection) keeps
// the session code, which uses random values, out of the prerendered shell.
export async function SessionNavbar({ variant }: { variant: NavbarVariant }) {
  await connection();
  const user = await getCurrentUser();
  // Staff pages name the signed-in account (and a recruiter's own name) in the account menu
  const account =
    variant === "staff" && user && user.role !== "applicant"
      ? await prisma.user.findUnique({
          where: { id: user.id },
          select: { email: true, fullName: true },
        })
      : null;
  return (
    <SiteNavbar
      role={user?.role ?? null}
      branch={user?.branch ?? null}
      email={account?.email ?? null}
      name={account?.fullName ?? null}
      variant={variant}
    />
  );
}
