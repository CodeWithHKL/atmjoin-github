"use server";

import bcrypt from "bcryptjs";
import { writeAudit } from "@/lib/audit";
import { AuthorizationError, requireRole } from "@/lib/auth/authz";
import { BCRYPT_ROUNDS } from "@/lib/config";
import { prisma } from "@/lib/db";
import { isUniqueViolation } from "@/lib/prisma-errors";
import { APPLICATION_CAP_KEY } from "@/lib/settings";
import {
  createRecruiterSchema,
  setApplicationCapSchema,
  setRecruiterActiveSchema,
  setRecruiterBranchSchema,
} from "@/lib/validation/admin";

export type AdminResult<T extends object = object> =
  | ({ ok: true } & T)
  | { ok: false; error: "invalid" | "forbidden" | "not_found" | "email_taken" | "no_change" };

function guard(error: unknown): AdminResult {
  if (error instanceof AuthorizationError) return { ok: false, error: "forbidden" };
  throw error;
}

export async function createRecruiter(input: unknown): Promise<AdminResult<{ userId: string }>> {
  try {
    const admin = await requireRole("super_admin");
    const parsed = createRecruiterSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: "invalid" };
    const { email, temporaryPassword, branch } = parsed.data;
    const passwordHash = await bcrypt.hash(temporaryPassword, BCRYPT_ROUNDS);

    try {
      const user = await prisma.$transaction(async (tx) => {
        const created = await tx.user.create({ data: { email, passwordHash, role: "recruiter", branch } });
        await writeAudit(tx, {
          actorId: admin.id,
          actorRole: "super_admin",
          action: "recruiter.create",
          entityType: "User",
          entityId: created.id,
          changedFields: ["email", "passwordHash", "role", "branch"],
        });
        return created;
      });
      return { ok: true, userId: user.id };
    } catch (error) {
      if (isUniqueViolation(error)) return { ok: false, error: "email_taken" };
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
      const recruiter = await tx.user.findFirst({ where: { id: userId, role: "recruiter" }, select: { branch: true } });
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
        const exists = await tx.user.findFirst({ where: { id: userId, role: "recruiter" }, select: { id: true } });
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

/** The most active applications one applicant may hold. Applies to the next apply; existing applications are untouched. */
export async function setApplicationCap(input: unknown): Promise<AdminResult> {
  try {
    const admin = await requireRole("super_admin");
    const parsed = setApplicationCapSchema.safeParse(input);
    if (!parsed.success) return { ok: false, error: "invalid" };
    const { cap } = parsed.data;

    return await prisma.$transaction(async (tx): Promise<AdminResult> => {
      await tx.systemSetting.upsert({
        where: { key: APPLICATION_CAP_KEY },
        create: { key: APPLICATION_CAP_KEY, intValue: cap, updatedById: admin.id },
        update: { intValue: cap, updatedById: admin.id },
      });
      await writeAudit(tx, {
        actorId: admin.id,
        actorRole: "super_admin",
        action: "setting.application_cap",
        entityType: "SystemSetting",
        entityId: APPLICATION_CAP_KEY,
        changedFields: ["intValue"],
      });
      return { ok: true };
    });
  } catch (error) {
    return guard(error);
  }
}
