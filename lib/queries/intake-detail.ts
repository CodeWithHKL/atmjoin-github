import type { Prisma } from "@/generated/prisma/client";
import type { EducationLevel, Gender, Stage } from "@/generated/prisma/enums";
import { getCurrentUser } from "@/lib/auth/authz";
import { dateOnlyToString, malaysiaNow, toMalaysiaDateTime } from "@/lib/clock";
import { prisma } from "@/lib/db";
import { intakeVisibility } from "@/lib/intake-rules";
import { countActiveApplicationsOf } from "@/lib/queries/applications";
import type { PublicIntakeCard } from "@/lib/queries/intakes";
import { sortRequirements, type RequirementRule } from "@/lib/requirements";

const STAGE_ORDER: readonly Stage[] = [
  "VERIFICATION",
  "APTITUDE",
  "MEDICAL",
  "PHYSICAL",
  "INTERVIEW",
];

export interface IntakeDetail extends PublicIntakeCard {
  ageMin: number;
  ageMax: number;
  minEducation: EducationLevel;
  minCgpa: number | null;
  aptitudePassScore: number;
  minHeightCm: number;
  bmiMin: number;
  bmiMax: number;
  weights: { academic: number; aptitude: number; physical: number; interview: number };
  benchmarks: { gender: Gender; maxRunSeconds: number; minPushUps: number; minSitUps: number }[];
  /** Extra items this intake asks for, in catalogue order. The core profile is always needed too. */
  requirements: RequirementRule[];
  /** One entry per stage, in order. Null fields are shown as "TBA". */
  schedule: { stage: Stage; date: string | null; time: string | null; venue: string | null }[];
}

/**
 * One published intake by its system code, for anyone. Drafts and completed intakes are not public, so they
 * return null (the page shows "not found"). No staff or applicant data.
 */
export async function getPublicIntakeDetail(code: string): Promise<IntakeDetail | null> {
  // Underscore allowed for Air Force codes, such as INT-AIR_FORCE-2026-0001
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(code)) return null;
  const row = await prisma.intake.findFirst({
    where: { code, status: "PUBLISHED" },
    include: INTAKE_DETAIL_INCLUDE,
  });
  if (!row) return null;
  return toIntakeDetail(row);
}

/** What `toIntakeDetail` needs loaded with the intake. */
export const INTAKE_DETAIL_INCLUDE = {
  benchmarks: true,
  stages: true,
  requirements: { select: { item: true, required: true } },
} as const;

type IntakeWithDetail = Prisma.IntakeGetPayload<{ include: typeof INTAKE_DETAIL_INCLUDE }>;

/** An intake as plain data for display: Malaysia times, numbers instead of decimals, requirements in order. */
export function toIntakeDetail(row: IntakeWithDetail): IntakeDetail {
  const now = malaysiaNow();
  const opensAt = toMalaysiaDateTime(row.opensAt);
  const closesAt = toMalaysiaDateTime(row.closesAt);
  return {
    id: row.id,
    code: row.code,
    branch: row.branch,
    track: row.track,
    title: row.title,
    quota: row.quota,
    opensAt,
    closesAt,
    location: row.location,
    visibility: intakeVisibility(opensAt, closesAt, now),
    ageMin: row.ageMin,
    ageMax: row.ageMax,
    minEducation: row.minEducation,
    minCgpa: row.minCgpa ? row.minCgpa.toNumber() : null,
    aptitudePassScore: row.aptitudePassScore,
    minHeightCm: row.minHeightCm,
    bmiMin: row.bmiMin.toNumber(),
    bmiMax: row.bmiMax.toNumber(),
    weights: {
      academic: row.weightAcademic,
      aptitude: row.weightAptitude,
      physical: row.weightPhysical,
      interview: row.weightInterview,
    },
    benchmarks: row.benchmarks.map(({ gender, maxRunSeconds, minPushUps, minSitUps }) => ({
      gender,
      maxRunSeconds,
      minPushUps,
      minSitUps,
    })),
    requirements: sortRequirements(row.requirements),
    schedule: STAGE_ORDER.map((stage) => {
      const found = row.stages.find((entry) => entry.stage === stage);
      return {
        stage,
        date: found?.scheduledOn ? dateOnlyToString(found.scheduledOn) : null,
        time: found?.scheduledTime ?? null,
        venue: found?.venue ?? null,
      };
    }),
  };
}

export type ApplyPanelState =
  | { kind: "visitor" }
  | { kind: "staff" }
  // alreadyApplied: a live (not withdrawn) application exists. withdrew: they withdrew earlier and may apply again while it is open.
  // activeCount: applications that count towards the limit, across all intakes.
  | { kind: "applicant"; hasProfile: boolean; alreadyApplied: boolean; withdrew: boolean; activeCount: number };

/** What the Apply panel should offer the current visitor. Reads the database, so it is never prerendered. */
export async function getApplyPanelState(intakeId: string): Promise<ApplyPanelState> {
  const user = await getCurrentUser();
  if (!user) return { kind: "visitor" };
  if (user.role !== "applicant") return { kind: "staff" };

  const profile = await prisma.applicantProfile.findUnique({
    where: { userId: user.id },
    select: { id: true },
  });
  if (!profile)
    return { kind: "applicant", hasProfile: false, alreadyApplied: false, withdrew: false, activeCount: 0 };
  const [existing, activeCount] = await Promise.all([
    prisma.application.findMany({
      where: { applicantId: profile.id, intakeId },
      select: { status: true },
    }),
    countActiveApplicationsOf(profile.id),
  ]);
  return {
    kind: "applicant",
    hasProfile: true,
    alreadyApplied: existing.some((application) => application.status !== "WITHDRAWN"),
    withdrew: existing.some((application) => application.status === "WITHDRAWN"),
    activeCount,
  };
}

/**
 * Which of these intakes the signed-in applicant has a live (not withdrawn) application to. Empty for visitors and
 * staff, so public lists can call it without checking who is looking.
 */
export async function listAppliedIntakeIds(intakeIds: readonly string[]): Promise<Set<string>> {
  if (intakeIds.length === 0) return new Set();
  const user = await getCurrentUser();
  if (!user || user.role !== "applicant") return new Set();
  const profile = await prisma.applicantProfile.findUnique({
    where: { userId: user.id },
    select: { id: true },
  });
  if (!profile) return new Set();
  const rows = await prisma.application.findMany({
    where: {
      applicantId: profile.id,
      intakeId: { in: [...intakeIds] },
      status: { not: "WITHDRAWN" },
    },
    select: { intakeId: true },
  });
  return new Set(rows.map((row) => row.intakeId));
}
