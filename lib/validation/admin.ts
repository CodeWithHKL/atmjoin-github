import { z } from "zod";
import { Branch } from "@/generated/prisma/enums";
import { PASSWORD_MIN_LENGTH } from "@/lib/config";

const idField = z.string().min(1).max(64);

export const createRecruiterSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  // A temporary password the super admin hands over; a forgotten one is replaced with a new one, never recovered.
  temporaryPassword: z.string().min(PASSWORD_MIN_LENGTH).max(200),
  branch: z.enum(Branch),
});

export const resetRecruiterPasswordSchema = z.object({
  userId: idField,
  temporaryPassword: z.string().min(PASSWORD_MIN_LENGTH).max(200),
});

export const setRecruiterBranchSchema = z.object({ userId: idField, branch: z.enum(Branch) });

export const setRecruiterActiveSchema = z.object({ userId: idField, active: z.boolean() });

export const announcementSchema = z.object({
  intakeId: idField,
  title: z.string().trim().min(3).max(120),
  // Plain text: it is rendered escaped, never as HTML.
  body: z.string().trim().min(1).max(2000),
});
