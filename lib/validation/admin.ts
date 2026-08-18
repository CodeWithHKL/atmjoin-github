import { z } from "zod";
import { Branch } from "@/generated/prisma/enums";
import { PASSWORD_MIN_LENGTH } from "@/lib/config";
import { APPLICATION_CAP_RANGE } from "@/lib/settings";

const idField = z.string().min(1).max(64);

export const createRecruiterSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  // A temporary password the super admin hands over; there is no password reset in v1.
  temporaryPassword: z.string().min(PASSWORD_MIN_LENGTH).max(200),
  branch: z.enum(Branch),
});

export const setRecruiterBranchSchema = z.object({ userId: idField, branch: z.enum(Branch) });

export const setApplicationCapSchema = z.object({
  cap: z.number().int().min(APPLICATION_CAP_RANGE.min).max(APPLICATION_CAP_RANGE.max),
});

export const setRecruiterActiveSchema = z.object({ userId: idField, active: z.boolean() });

/**
 * A reveal needs a stated reason, kept in the audit log. The reason must not itself
 * carry the data being protected, so anything shaped like an IC number is refused.
 */
export const revealReasonSchema = z
  .string()
  .trim()
  .min(10, "Give a reason of at least 10 characters")
  .max(300)
  .refine(
    (value) => !/\d{6}-?\d{2}-?\d{4}/.test(value),
    "The reason must not contain an IC number",
  );

export const revealSchema = z.object({ applicationId: idField, reason: revealReasonSchema });

export const announcementSchema = z.object({
  intakeId: idField,
  title: z.string().trim().min(3).max(120),
  // Plain text: it is rendered escaped, never as HTML.
  body: z.string().trim().min(1).max(2000),
});

// Application codes are system generated, e.g. APP-ARMY-2026-0009
export const revealByCodeSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^APP-[A-Z_]+-\d{4}-\d{4,}$/),
  kind: z.enum(["IC", "MEDICAL"]),
  reason: revealReasonSchema,
});
