import type { DocumentKind, RequirementItem } from "@/generated/prisma/enums";
import { requireApplicant, requireRecruiter } from "@/lib/auth/authz";
import { prisma } from "@/lib/db";
import {
  DOCUMENT_ITEM_KIND,
  INFO_ITEMS,
  isDocumentItem,
  isSensitiveItem,
  parseInfoAnswer,
  requirementsLocked,
  sortRequirements,
  type InfoItem,
  type RequirementRule,
} from "@/lib/requirements";

export interface IntakeRequirementsView {
  requirements: RequirementRule[];
  /** True once the intake has an application or is completed; the editor shows the list read-only. */
  locked: boolean;
}

/** An intake's extra requirements, for a recruiter of the intake's branch only. */
export async function getIntakeRequirements(intakeId: string): Promise<IntakeRequirementsView | null> {
  const recruiter = await requireRecruiter();
  const intake = await prisma.intake.findFirst({
    where: { id: intakeId, branch: recruiter.branch },
    select: {
      status: true,
      requirements: { select: { item: true, required: true } },
      _count: { select: { applications: true } },
    },
  });
  if (!intake) return null;
  return {
    requirements: sortRequirements(intake.requirements),
    locked: requirementsLocked({ status: intake.status, applicationCount: intake._count.applications }),
  };
}

export type ApplyRequirement =
  | { item: InfoItem; required: boolean; kind: "info"; prefill: unknown }
  | { item: RequirementItem; required: boolean; kind: "document"; documentKind: DocumentKind; uploaded: { id: string; fileName: string } | null };

/**
 * What the apply form for one intake needs, pre-filled from the applicant's own profile answers
 * and current documents. Published intakes only. The server rechecks all of it on submit.
 */
export async function getApplyRequirements(intakeId: string): Promise<ApplyRequirement[] | null> {
  const applicant = await requireApplicant();
  const intake = await prisma.intake.findFirst({
    where: { id: intakeId, status: "PUBLISHED" },
    select: { requirements: { select: { item: true, required: true } } },
  });
  if (!intake) return null;
  const profileId = applicant.profileId ?? "";
  const [answers, documents] = await Promise.all([
    prisma.profileAnswer.findMany({ where: { profileId }, select: { item: true, value: true } }),
    prisma.document.findMany({ where: { profileId, supersededAt: null }, select: { id: true, kind: true, fileName: true } }),
  ]);

  return sortRequirements(intake.requirements).map((rule): ApplyRequirement => {
    if (isDocumentItem(rule.item)) {
      const documentKind = DOCUMENT_ITEM_KIND[rule.item];
      const found = documents.find((document) => document.kind === documentKind);
      return {
        item: rule.item,
        required: rule.required,
        kind: "document",
        documentKind,
        uploaded: found ? { id: found.id, fileName: found.fileName } : null,
      };
    }
    const item = rule.item as InfoItem;
    const saved = answers.find((answer) => answer.item === item);
    return { item, required: rule.required, kind: "info", prefill: saved ? parseInfoAnswer(item, saved.value) : null };
  });
}

/** The applicant's own saved answers, for the profile page. Values that no longer fit the catalogue are left out. */
export async function getMyProfileAnswers(): Promise<Partial<Record<InfoItem, unknown>>> {
  const applicant = await requireApplicant();
  if (!applicant.profileId) return {};
  const rows = await prisma.profileAnswer.findMany({
    where: { profileId: applicant.profileId },
    select: { item: true, value: true },
  });
  const answers: Partial<Record<InfoItem, unknown>> = {};
  for (const row of rows) {
    const item = row.item as InfoItem;
    if (!INFO_ITEMS.includes(item)) continue;
    const value = parseInfoAnswer(item, row.value);
    if (value !== null) answers[item] = value;
  }
  return answers;
}

export type SubmittedItem =
  | { item: InfoItem; required: boolean; kind: "info"; answered: true; sensitive: false; value: unknown }
  /** Sensitive: the value comes only through the audited revealApplicationAnswer. */
  | { item: InfoItem; required: boolean; kind: "info"; answered: true; sensitive: true }
  | { item: InfoItem; required: boolean; kind: "info"; answered: false }
  | {
      item: RequirementItem;
      required: boolean;
      kind: "document";
      document: { id: string; fileName: string; contentType: string; uploadedAt: Date } | null;
    };

/**
 * What one application submitted for its intake's requirements, for a recruiter of the intake's
 * branch. The values are the snapshot taken at apply time, not the applicant's current profile.
 */
export async function getApplicationSubmission(applicationId: string): Promise<SubmittedItem[] | null> {
  const recruiter = await requireRecruiter();
  const application = await prisma.application.findFirst({
    where: { id: applicationId, intake: { branch: recruiter.branch } },
    select: {
      intake: { select: { requirements: { select: { item: true, required: true } } } },
      answers: { select: { item: true, value: true } },
      documents: {
        select: {
          item: true,
          document: { select: { id: true, fileName: true, contentType: true, uploadedAt: true } },
        },
      },
    },
  });
  if (!application) return null;

  return sortRequirements(application.intake.requirements).map((rule): SubmittedItem => {
    if (isDocumentItem(rule.item)) {
      const linked = application.documents.find((entry) => entry.item === rule.item);
      return { item: rule.item, required: rule.required, kind: "document", document: linked?.document ?? null };
    }
    const item = rule.item as InfoItem;
    const answer = application.answers.find((entry) => entry.item === item);
    if (!answer) return { item, required: rule.required, kind: "info", answered: false };
    if (isSensitiveItem(item)) return { item, required: rule.required, kind: "info", answered: true, sensitive: true };
    return { item, required: rule.required, kind: "info", answered: true, sensitive: false, value: answer.value };
  });
}
