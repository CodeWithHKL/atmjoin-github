"use server";

import { writeAudit } from "@/lib/audit";
import { AuthorizationError, requireRole } from "@/lib/auth/authz";
import { toDateOnly, dateOnlyToString } from "@/lib/clock";
import { prisma } from "@/lib/db";
import { changedFields } from "@/lib/intake-mapper";
import { isUniqueViolation } from "@/lib/prisma-errors";
import { profileInputSchema } from "@/lib/validation/profile";

export type ProfileResult =
  | { ok: true }
  // `fields` names the inputs that failed validation, never their values.
  | { ok: false; error: "invalid"; fields: string[] }
  | { ok: false; error: "forbidden" | "ic_taken" };

export async function saveApplicantProfile(input: unknown): Promise<ProfileResult> {
  try {
    const applicant = await requireRole("applicant");
    const parsed = profileInputSchema.safeParse(input);
    if (!parsed.success) {
      const fields = [...new Set(parsed.error.issues.map((issue) => String(issue.path[0] ?? "")))].filter(Boolean);
      return { ok: false, error: "invalid", fields };
    }
    const data = parsed.data;

    const existing = await prisma.applicantProfile.findUnique({ where: { userId: applicant.id } });
    const columns = {
      fullName: data.fullName,
      icNumber: data.icNumber,
      dateOfBirth: toDateOnly(data.dateOfBirth),
      gender: data.gender,
      citizenMalaysian: data.citizenMalaysian,
      education: data.education,
      cgpa: data.cgpa,
      phone: data.phone,
      address: data.address,
    };

    try {
      await prisma.$transaction(async (tx) => {
        const profile = await tx.applicantProfile.upsert({
          where: { userId: applicant.id },
          create: { ...columns, userId: applicant.id },
          update: columns,
        });
        const before = existing
          ? {
              ...data,
              fullName: existing.fullName,
              icNumber: existing.icNumber,
              dateOfBirth: dateOnlyToString(existing.dateOfBirth),
              gender: existing.gender,
              citizenMalaysian: existing.citizenMalaysian,
              education: existing.education,
              cgpa: existing.cgpa ? existing.cgpa.toNumber() : null,
              phone: existing.phone,
              address: existing.address,
            }
          : null;
        // Field names only: IC, phone and address values never reach the audit log.
        const changed = before ? changedFields(before, data) : Object.keys(data);
        if (changed.length > 0) {
          await writeAudit(tx, {
            actorId: applicant.id,
            actorRole: "applicant",
            action: existing ? "profile.update" : "profile.create",
            entityType: "ApplicantProfile",
            entityId: profile.id,
            changedFields: changed,
          });
        }
      });
    } catch (error) {
      if (isUniqueViolation(error)) return { ok: false, error: "ic_taken" };
      throw error;
    }
    return { ok: true };
  } catch (error) {
    if (error instanceof AuthorizationError) return { ok: false, error: "forbidden" };
    throw error;
  }
}
