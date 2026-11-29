"use server";

import { z } from "zod";
import type { Prisma } from "@/generated/prisma/client";
import { writeAudit } from "@/lib/audit";
import { AuthorizationError, requireApplicant, requireRole } from "@/lib/auth/authz";
import { toDateOnly, dateOnlyToString } from "@/lib/clock";
import { prisma } from "@/lib/db";
import { changedFields } from "@/lib/intake-mapper";
import { isUniqueViolation } from "@/lib/prisma-errors";
import { INFO_ITEMS, parseInfoAnswer, type InfoItem } from "@/lib/requirements";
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

export type ProfileAnswersResult =
  | { ok: true }
  // Item names only, never the values that failed.
  | { ok: false; error: "invalid"; items: string[] }
  | { ok: false; error: "forbidden" | "profile_required" };

/**
 * Saves the applicant's answers to catalogue information items, keyed by item. null clears an
 * answer. Submitted applications keep their own copy, so this never changes one already sent.
 */
export async function saveProfileAnswers(input: unknown): Promise<ProfileAnswersResult> {
  try {
    const applicant = await requireApplicant();
    if (!applicant.profileId) return { ok: false, error: "profile_required" };
    const profileId = applicant.profileId;
    const shape = z.record(z.string().max(64), z.unknown()).safeParse(input);
    if (!shape.success) return { ok: false, error: "invalid", items: [] };

    const bad: string[] = [];
    const updates: { item: InfoItem; value: unknown }[] = [];
    for (const [key, raw] of Object.entries(shape.data)) {
      if (!(INFO_ITEMS as readonly string[]).includes(key)) {
        bad.push(key);
        continue;
      }
      const item = key as InfoItem;
      if (raw === null) {
        updates.push({ item, value: null });
        continue;
      }
      const value = parseInfoAnswer(item, raw);
      if (value === null) bad.push(item);
      else updates.push({ item, value });
    }
    if (bad.length > 0) return { ok: false, error: "invalid", items: bad.sort() };

    await prisma.$transaction(async (tx) => {
      const saved = await tx.profileAnswer.findMany({ where: { profileId }, select: { item: true, value: true } });
      const before = new Map(saved.map((answer) => [answer.item, answer.value]));
      const changed: InfoItem[] = [];
      for (const update of updates) {
        if (update.value === null) {
          if (!before.has(update.item)) continue;
          await tx.profileAnswer.deleteMany({ where: { profileId, item: update.item } });
        } else {
          const previous = before.has(update.item) ? parseInfoAnswer(update.item, before.get(update.item)) : null;
          if (JSON.stringify(previous) === JSON.stringify(update.value)) continue;
          const value = update.value as Prisma.InputJsonValue;
          await tx.profileAnswer.upsert({
            where: { profileId_item: { profileId, item: update.item } },
            create: { profileId, item: update.item, value },
            update: { value },
          });
        }
        changed.push(update.item);
      }
      if (changed.length > 0) {
        await writeAudit(tx, {
          actorId: applicant.id,
          actorRole: "applicant",
          action: "profile.answers",
          entityType: "ApplicantProfile",
          entityId: profileId,
          changedFields: changed,
        });
      }
    });
    return { ok: true };
  } catch (error) {
    if (error instanceof AuthorizationError) return { ok: false, error: "forbidden" };
    throw error;
  }
}
