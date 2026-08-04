import { z } from "zod";
import { ResultOutcome, Stage } from "@/generated/prisma/enums";

const idField = z.string().min(1).max(64);

const remarkField = z
  .string()
  .trim()
  .max(500)
  .nullish()
  .transform((value) => (value ? value : null));

const base = { applicationId: idField, remark: remarkField };

// One variant per stage. Aptitude, Medical and Physical enter measurements and the system
// derives pass or fail from the intake's criteria; Verification and Interview are decided
// by the recruiter or panel.
export const enterResultSchema = z.discriminatedUnion("stage", [
  z.object({ ...base, stage: z.literal("VERIFICATION"), outcome: z.enum(ResultOutcome) }),
  z.object({ ...base, stage: z.literal("APTITUDE"), score: z.number().int().min(0).max(100) }),
  z.object({
    ...base,
    stage: z.literal("MEDICAL"),
    heightCm: z.number().int().min(100).max(250),
    weightKg: z.number().min(20).max(300).multipleOf(0.1),
    fitForService: z.boolean(),
    doctorNote: z.string().trim().max(500).nullish().transform((value) => (value ? value : null)),
  }),
  z.object({
    ...base,
    stage: z.literal("PHYSICAL"),
    // Positive: the benchmark comparison and any run fraction divide by it.
    runSeconds: z.number().int().min(1).max(7200),
    pushUps: z.number().int().min(0).max(500),
    sitUps: z.number().int().min(0).max(500),
  }),
  z.object({
    ...base,
    stage: z.literal("INTERVIEW"),
    score: z.number().int().min(0).max(100),
    outcome: z.enum(["PASSED", "FAILED"]),
  }),
]);

export type EnterResultInput = z.infer<typeof enterResultSchema>;

export const flagResultSchema = z.object({
  applicationId: idField,
  stage: z.enum(Stage),
  remark: z.string().trim().min(1).max(500),
});

export const finalizeStageSchema = z.object({
  intakeId: idField,
  stage: z.enum(Stage),
});

export const stageScheduleSchema = z.object({
  intakeId: idField,
  stage: z.enum(Stage),
  scheduledOn: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .refine((value) => !Number.isNaN(Date.parse(`${value}T00:00:00Z`)))
    .nullable(),
  scheduledTime: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
    .nullable(),
  venue: z.string().trim().min(2).max(160).nullable(),
});
