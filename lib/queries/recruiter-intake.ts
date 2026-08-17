import type { IntakeStatus } from "@/generated/prisma/enums";
import { requireRecruiter } from "@/lib/auth/authz";
import { prisma } from "@/lib/db";
import { storedIntakeToInput } from "@/lib/intake-mapper";
import type { IntakeInput } from "@/lib/validation/intake";

export interface BranchIntakeDetail {
  id: string;
  code: string;
  status: IntakeStatus;
  input: IntakeInput;
  applicationCount: number;
  verificationFinalized: boolean;
  interviewFinalized: boolean;
}

/** One intake of the signed-in recruiter's own branch with everything the edit form needs, or null if not theirs. */
export async function getBranchIntake(intakeId: string): Promise<BranchIntakeDetail | null> {
  const recruiter = await requireRecruiter();
  const row = await prisma.intake.findFirst({
    where: { id: intakeId, branch: recruiter.branch },
    include: { benchmarks: true, stages: true, _count: { select: { applications: true } } },
  });
  if (!row) return null;
  const finalized = (stage: "VERIFICATION" | "INTERVIEW") =>
    row.stages.some((entry) => entry.stage === stage && entry.finalizedAt !== null);
  return {
    id: row.id,
    code: row.code,
    status: row.status,
    input: storedIntakeToInput(row),
    applicationCount: row._count.applications,
    verificationFinalized: finalized("VERIFICATION"),
    interviewFinalized: finalized("INTERVIEW"),
  };
}
