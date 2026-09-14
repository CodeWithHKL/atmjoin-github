import { z } from "zod";
import { EducationLevel, Track } from "@/generated/prisma/enums";
import { trackEducationRule } from "@/lib/track-rules";

// Malaysia wall-clock time, the format of <input type="datetime-local">.
const dateTimeString = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/)
  .refine((value) => !Number.isNaN(Date.parse(`${value}:00Z`)), "Invalid date and time");

const benchmarkSchema = z.object({
  // Must be positive: the run fraction divides by the applicant's time.
  maxRunSeconds: z.number().int().min(1).max(7200),
  minPushUps: z.number().int().min(0).max(500),
  minSitUps: z.number().int().min(0).max(500),
});

export const intakeInputSchema = z
  .object({
    title: z.string().trim().min(3).max(120),
    track: z.enum(Track),
    quota: z.number().int().min(1).max(100_000),
    opensAt: dateTimeString,
    closesAt: dateTimeString,
    location: z.string().trim().min(2).max(120),
    weights: z.object({
      academic: z.number().int().min(0).max(100),
      aptitude: z.number().int().min(0).max(100),
      physical: z.number().int().min(0).max(100),
      interview: z.number().int().min(0).max(100),
    }),
    ageMin: z.number().int().min(16).max(60),
    ageMax: z.number().int().min(16).max(60),
    minEducation: z.enum(EducationLevel),
    minCgpa: z.number().min(0).max(4).nullable(),
    aptitudePassScore: z.number().int().min(0).max(100),
    minHeightCm: z.number().int().min(120).max(220),
    bmiMin: z.number().min(10).max(40),
    bmiMax: z.number().min(10).max(40),
    benchmarks: z.object({ MALE: benchmarkSchema, FEMALE: benchmarkSchema }),
  })
  .superRefine((value, ctx) => {
    const fail = (path: (string | number)[], message: string) => ctx.addIssue({ code: "custom", path, message });

    if (value.closesAt <= value.opensAt) fail(["closesAt"], "Close time must be after open time");
    const { academic, aptitude, physical, interview } = value.weights;
    if (academic + aptitude + physical + interview !== 100) fail(["weights"], "Weights must sum to 100");
    if (value.ageMin > value.ageMax) fail(["ageMax"], "Maximum age is below minimum age");
    if (value.bmiMin > value.bmiMax) fail(["bmiMax"], "Maximum BMI is below minimum BMI");

    const rule = trackEducationRule(value.track);
    if (!rule.allowedMinimums.includes(value.minEducation)) {
      fail(["minEducation"], "Minimum education not allowed for this track");
    }
    if (rule.requiresCgpa && value.minCgpa === null) fail(["minCgpa"], "Minimum CGPA is required for this track");
    if (!rule.requiresCgpa && value.minCgpa !== null) fail(["minCgpa"], "CGPA does not apply to this track");
  });

export type IntakeInput = z.infer<typeof intakeInputSchema>;
