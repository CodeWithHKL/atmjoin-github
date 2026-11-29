"use server";

import bcrypt from "bcryptjs";
import { writeAudit } from "@/lib/audit";
import { AuthorizationError, requireRole } from "@/lib/auth/authz";
import { BCRYPT_ROUNDS } from "@/lib/config";
import { prisma } from "@/lib/db";
import { isUniqueViolation } from "@/lib/prisma-errors";
import {
  createRecruiterSchema,
  resetRecruiterPasswordSchema,
  updateRecruiterDetailsSchema,
  setRecruiterActiveSchema,
  setRecruiterBranchSchema,
} from "@/lib/validation/admin";

export type AdminResult<T extends object = object> =
  | ({ ok: true } & T)
  | {
      ok: false;
      error:
        | "invalid"
        | "forbidden"
        | "not_found"
        | "email_taken"
        | "service_number_taken"
        | "no_change";
    };

function guard(error: unknown): AdminResult {
  if (error instanceof AuthorizationError) return { ok: false, error: "forbidden" };
  throw error;
}

export async function createRecruiter(input: unknown): Promise<AdminResult<{ userId: string }>> {
  try {
    const admin = await requireRole("super_admin");
    const parsed = createRecruiterSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: "invalid" };
    const { email, fullName, serviceNumber, temporaryPassword, branch } = parsed.data;
    const passwordHash = await bcrypt.hash(temporaryPassword, BCRYPT_ROUNDS);

    try {
      const user = await prisma.$transaction(async (tx) => {
        const created = await tx.user.create({
          data: { email, fullName, serviceNumber, passwordHash, role: "recruiter", branch },
        });
        await writeAudit(tx, {
          actorId: admin.id,
          actorRole: "super_admin",
          action: "recruiter.create",
          entityType: "User",
          entityId: created.id,
          changedFields: ["email", "fullName", "serviceNumber", "passwordHash", "role", "branch"],
        });
        return created;
      });
      return { ok: true, userId: user.id };
    } catch (error) {
      if (isUniqueViolation(error))
        return { ok: false, error: await whichIsTaken(email, serviceNumber) };
      throw error;
    }
  } catch (error) {
    return guard(error) as AdminResult<{ userId: string }>;
  }
}

/** Takes effect on the recruiter's very next request: the session is re-read from the database. */
export async function setRecruiterBranch(input: unknown): Promise<AdminResult> {
  try {
    const admin = await requireRole("super_admin");
    const parsed = setRecruiterBranchSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: "invalid" };
    const { userId, branch } = parsed.data;

    return await prisma.$transaction(async (tx): Promise<AdminResult> => {
      const recruiter = await tx.user.findFirst({
        where: { id: userId, role: "recruiter" },
        select: { branch: true },
      });
      if (!recruiter) return { ok: false, error: "not_found" };
      if (recruiter.branch === branch) return { ok: false, error: "no_change" };
      await tx.user.update({ where: { id: userId }, data: { branch } });
      await writeAudit(tx, {
        actorId: admin.id,
        actorRole: "super_admin",
        action: "recruiter.set_branch",
        entityType: "User",
        entityId: userId,
        changedFields: ["branch"],
      });
      return { ok: true };
    });
  } catch (error) {
    return guard(error);
  }
}

export async function setRecruiterActive(input: unknown): Promise<AdminResult> {
  try {
    const admin = await requireRole("super_admin");
    const parsed = setRecruiterActiveSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: "invalid" };
    const { userId, active } = parsed.data;

    return await prisma.$transaction(async (tx): Promise<AdminResult> => {
      // Only recruiter accounts are managed here: never applicants, never other admins.
      const result = await tx.user.updateMany({
        where: { id: userId, role: "recruiter", active: !active },
        data: { active },
      });
      if (result.count !== 1) {
        const exists = await tx.user.findFirst({
          where: { id: userId, role: "recruiter" },
          select: { id: true },
        });
        return { ok: false, error: exists ? "no_change" : "not_found" };
      }
      await writeAudit(tx, {
        actorId: admin.id,
        actorRole: "super_admin",
        action: active ? "recruiter.activate" : "recruiter.deactivate",
        entityType: "User",
        entityId: userId,
        changedFields: ["active"],
      });
      return { ok: true };
    });
  } catch (error) {
    return guard(error);
  }
}

/**
 * Replaces a recruiter's password with a new temporary one the super admin hands over, for when the first one is
 * forgotten. Passwords are stored only as hashes, so the old one is never shown or recovered. The audit entry names
 * the field, never the value. Sessions already signed in stay signed in (JWT); deactivate first to end them.
 */
export async function resetRecruiterPassword(input: unknown): Promise<AdminResult> {
  try {
    const admin = await requireRole("super_admin");
    const parsed = resetRecruiterPasswordSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: "invalid" };
    const { userId, temporaryPassword } = parsed.data;
    const passwordHash = await bcrypt.hash(temporaryPassword, BCRYPT_ROUNDS);

    return await prisma.$transaction(async (tx): Promise<AdminResult> => {
      // Only recruiter accounts: never applicants, never other admins
      const result = await tx.user.updateMany({
        where: { id: userId, role: "recruiter" },
        data: { passwordHash },
      });
      if (result.count !== 1) return { ok: false, error: "not_found" };
      await writeAudit(tx, {
        actorId: admin.id,
        actorRole: "super_admin",
        action: "recruiter.reset_password",
        entityType: "User",
        entityId: userId,
        changedFields: ["passwordHash"],
      });
      return { ok: true };
    });
  } catch (error) {
    return guard(error);
  }
}

/** After a unique violation: which of the two identifying values another account already has. */
async function whichIsTaken(
  email: string,
  serviceNumber: string,
): Promise<"email_taken" | "service_number_taken"> {
  const holder = await prisma.user.findFirst({ where: { serviceNumber }, select: { email: true } });
  return holder && holder.email !== email ? "service_number_taken" : "email_taken";
}

/** Corrects a recruiter's name or service number. The audit entry names the fields changed, never the values. */
export async function updateRecruiterDetails(input: unknown): Promise<AdminResult> {
  try {
    const admin = await requireRole("super_admin");
    const parsed = updateRecruiterDetailsSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: "invalid" };
    const { userId, fullName, serviceNumber } = parsed.data;

    try {
      return await prisma.$transaction(async (tx): Promise<AdminResult> => {
        const current = await tx.user.findFirst({
          where: { id: userId, role: "recruiter" },
          select: { fullName: true, serviceNumber: true },
        });
        if (!current) return { ok: false, error: "not_found" };
        const changed = [
          ...(current.fullName !== fullName ? ["fullName"] : []),
          ...(current.serviceNumber !== serviceNumber ? ["serviceNumber"] : []),
        ];
        if (changed.length === 0) return { ok: false, error: "no_change" };
        await tx.user.update({ where: { id: userId }, data: { fullName, serviceNumber } });
        await writeAudit(tx, {
          actorId: admin.id,
          actorRole: "super_admin",
          action: "recruiter.update",
          entityType: "User",
          entityId: userId,
          changedFields: changed,
        });
        return { ok: true };
      });
    } catch (error) {
      if (isUniqueViolation(error)) return { ok: false, error: "service_number_taken" };
      throw error;
    }
  } catch (error) {
    return guard(error);
  }
}
