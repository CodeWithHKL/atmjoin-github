import { z } from "zod";
import { EducationLevel, Gender } from "@/generated/prisma/enums";

export const profileInputSchema = z
  .object({
    fullName: z.string().trim().min(2).max(120),
    // Stored as 12 digits; accepts the common 000000-00-0000 form.
    icNumber: z
      .string()
      .trim()
      .transform((value) => value.replace(/-/g, ""))
      .pipe(z.string().regex(/^\d{12}$/, "IC number must be 12 digits")),
    dateOfBirth: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .refine((value) => !Number.isNaN(Date.parse(`${value}T00:00:00Z`)), "Invalid date"),
    gender: z.enum(Gender),
    citizenMalaysian: z.boolean(),
    education: z.enum(EducationLevel),
    cgpa: z.number().min(0).max(4).nullable(),
    phone: z.string().trim().max(20).nullable(),
    address: z.string().trim().max(300).nullable(),
  })
  .superRefine((value, ctx) => {
    if (value.education === "DEGREE" && value.cgpa === null) {
      ctx.addIssue({ code: "custom", path: ["cgpa"], message: "CGPA is required for a degree" });
    }
  });

export type ProfileInput = z.infer<typeof profileInputSchema>;
