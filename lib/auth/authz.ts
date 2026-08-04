import { auth } from "@/auth";
import { prisma } from "@/lib/db";
import type { Branch, Role } from "@/generated/prisma/client";

export interface CurrentUser {
  id: string;
  role: Role;
  branch: Branch | null;
}

export class AuthorizationError extends Error {
  constructor(message = "Not authorised") {
    super(message);
    this.name = "AuthorizationError";
  }
}

/**
 * Re-reads the user from the database on every call, so deactivating an account
 * or changing a branch takes effect immediately, not at token expiry.
 */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return null;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true, branch: true, active: true },
  });
  if (!user || !user.active) return null;
  return { id: user.id, role: user.role, branch: user.branch };
}

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) throw new AuthorizationError("Sign in required");
  return user;
}

export async function requireRole(role: Role): Promise<CurrentUser> {
  const user = await requireUser();
  if (user.role !== role) throw new AuthorizationError();
  return user;
}

export interface RecruiterUser extends CurrentUser {
  role: "recruiter";
  branch: Branch;
}

export async function requireRecruiter(): Promise<RecruiterUser> {
  const user = await requireRole("recruiter");
  if (!user.branch) throw new AuthorizationError("Recruiter has no branch assigned");
  return { ...user, role: "recruiter", branch: user.branch };
}

/** Every recruiter read and write must pass the resource's branch through this. */
export function assertBranchScope(user: RecruiterUser, resourceBranch: Branch): void {
  if (user.branch !== resourceBranch) throw new AuthorizationError();
}

export interface ApplicantUser extends CurrentUser {
  role: "applicant";
  profileId: string | null;
}

export async function requireApplicant(): Promise<ApplicantUser> {
  const user = await requireRole("applicant");
  const profile = await prisma.applicantProfile.findUnique({ where: { userId: user.id }, select: { id: true } });
  return { ...user, role: "applicant", profileId: profile?.id ?? null };
}
