import { z } from "zod";
import { PASSWORD_MIN_LENGTH } from "@/lib/config";

const emailField = z.string().trim().toLowerCase().email().max(254);

export const loginSchema = z.object({
  email: emailField,
  password: z.string().min(1).max(200),
});

export const applicantSignupSchema = z.object({
  email: emailField,
  password: z.string().min(PASSWORD_MIN_LENGTH).max(200),
});
