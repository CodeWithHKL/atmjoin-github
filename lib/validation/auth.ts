import { z } from "zod";
import { PASSWORD_MIN_LENGTH } from "@/lib/config";

const emailField = z.string().trim().toLowerCase().email().max(254);

export const loginSchema = z.object({
  email: emailField,
  password: z.string().min(1).max(200),
});

export const applicantSignupSchema = z
  .object({
    email: emailField,
    password: z.string().min(PASSWORD_MIN_LENGTH).max(200),
    confirmPassword: z.string().max(200),
  })
  // Checked here as well as in the form, since the form is never trusted
  .refine((value) => value.password === value.confirmPassword, {
    path: ["confirmPassword"],
    message: "The two passwords do not match",
  });
