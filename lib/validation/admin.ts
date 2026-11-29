import { z } from "zod";
import { Branch } from "@/generated/prisma/enums";
import { PASSWORD_MIN_LENGTH } from "@/lib/config";

const idField = z.string().min(1).max(64);

const fullNameField = z.string().trim().min(2).max(120);
// PROPOSED format (the real ATM one is unknown): letters, digits and dashes, stored in capitals, e.g. TDM-1234567
const serviceNumberField = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9][A-Z0-9-]{2,23}$/);

export const createRecruiterSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  fullName: fullNameField,
  serviceNumber: serviceNumberField,
  // A temporary password the super admin hands over; a forgotten one is replaced with a new one, never recovered.
  temporaryPassword: z.string().min(PASSWORD_MIN_LENGTH).max(200),
  branch: z.enum(Branch),
});

export const updateRecruiterDetailsSchema = z.object({
  userId: idField,
  fullName: fullNameField,
  serviceNumber: serviceNumberField,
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
