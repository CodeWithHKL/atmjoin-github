import { z } from "zod";
import { DocumentKind, RequirementItem, type IntakeStatus } from "@/generated/prisma/enums";

/**
 * The catalogue a recruiter picks an intake's extra requirements from. The core profile (identity,
 * education, contact, IC copy, certificate, photo) is not part of it: every intake needs that.
 * The items are PROPOSED from general Malaysian public-sector forms, not a confirmed ATM list.
 */

export type DocumentItem = Extract<RequirementItem, `DOC_${string}`>;
export type InfoItem = Exclude<RequirementItem, DocumentItem>;

export function isDocumentItem(item: RequirementItem): item is DocumentItem {
  return item.startsWith("DOC_");
}

export const DOCUMENT_ITEM_KIND = {
  DOC_SPM_CERTIFICATE: DocumentKind.SPM_CERTIFICATE,
  DOC_TRANSCRIPT: DocumentKind.TRANSCRIPT,
  DOC_MUET_RESULT: DocumentKind.MUET_RESULT,
  DOC_DRIVING_LICENCE: DocumentKind.DRIVING_LICENCE,
  DOC_PROFESSIONAL_CERTIFICATE: DocumentKind.PROFESSIONAL_CERTIFICATE,
  DOC_BIRTH_CERTIFICATE: DocumentKind.BIRTH_CERTIFICATE,
} as const satisfies Record<DocumentItem, DocumentKind>;

export const RELATIONSHIPS = ["PARENT", "SPOUSE", "SIBLING", "GUARDIAN", "OTHER"] as const;
export const MARITAL_STATUSES = ["SINGLE", "MARRIED", "DIVORCED", "WIDOWED"] as const;
export const SPM_GRADES = ["A+", "A", "A-", "B+", "B", "C+", "C", "D", "E", "G", "TH"] as const;
export const LICENCE_CLASSES = ["A", "A1", "B", "B1", "B2", "C", "D", "DA", "E", "E1", "E2", "F", "G", "H", "I", "M"] as const;
export const ACTIVITY_LEVELS = ["SCHOOL", "DISTRICT", "STATE", "NATIONAL", "INTERNATIONAL"] as const;

const text = (min: number, max: number) => z.string().trim().min(min).max(max);
const year = z.number().int().min(1970).max(2100);

function noDuplicates(values: readonly string[]): boolean {
  const normalised = values.map((value) => value.toLowerCase());
  return new Set(normalised).size === normalised.length;
}

/** One schema per information item. A missing key fails to compile. */
export const INFO_ITEM_SCHEMAS = {
  NEXT_OF_KIN: z.object({
    name: text(2, 120),
    relationship: z.enum(RELATIONSHIPS),
    phone: z.string().trim().regex(/^\+?[0-9][0-9 -]{6,19}$/, "Enter a valid phone number"),
  }),
  MARITAL_STATUS: z.object({ status: z.enum(MARITAL_STATUSES) }),
  SPM_RESULTS: z.object({
    year,
    subjects: z
      .array(z.object({ subject: text(2, 80), grade: z.enum(SPM_GRADES) }))
      .min(1)
      .max(15)
      .refine((subjects) => noDuplicates(subjects.map((entry) => entry.subject)), "Each subject once"),
  }),
  FIELD_OF_STUDY: z.object({ field: text(2, 120), institution: text(2, 160), graduationYear: year }),
  DRIVING_LICENCE_CLASS: z.object({
    classes: z
      .array(z.enum(LICENCE_CLASSES))
      .min(1)
      .max(LICENCE_CLASSES.length)
      .refine((classes) => noDuplicates(classes), "Each class once"),
  }),
  DECLARATIONS: z
    .object({
      criminalRecord: z.boolean(),
      drugInvolvement: z.boolean(),
      bankruptcy: z.boolean(),
      chronicIllness: z.boolean(),
      details: z.string().trim().max(1000).nullable(),
      // The applicant must confirm the information is true; false is not an answer.
      truthful: z.literal(true),
    })
    .refine(
      (value) =>
        !(value.criminalRecord || value.drugInvolvement || value.bankruptcy || value.chronicIllness) ||
        (value.details !== null && value.details.length > 0),
      { message: "Explain any 'yes' answer", path: ["details"] },
    ),
  SPORTS_COCURRICULAR: z.object({
    activities: z
      .array(z.object({ activity: text(2, 120), level: z.enum(ACTIVITY_LEVELS) }))
      .min(1)
      .max(10)
      .refine((activities) => noDuplicates(activities.map((entry) => entry.activity)), "Each activity once"),
  }),
} satisfies Record<InfoItem, z.ZodType>;

export type InfoAnswer<I extends InfoItem> = z.infer<(typeof INFO_ITEM_SCHEMAS)[I]>;

/**
 * Masked in the recruiter's view until an audited reveal: next of kin holds a third person's
 * phone number, and declarations hold health and criminal history.
 */
const SENSITIVE_ITEMS: ReadonlySet<RequirementItem> = new Set<RequirementItem>(["NEXT_OF_KIN", "DECLARATIONS"]);

export function isSensitiveItem(item: RequirementItem): boolean {
  return SENSITIVE_ITEMS.has(item);
}

export const ALL_REQUIREMENT_ITEMS: readonly RequirementItem[] = Object.values(RequirementItem);
export const INFO_ITEMS: readonly InfoItem[] = ALL_REQUIREMENT_ITEMS.filter(
  (item): item is InfoItem => !isDocumentItem(item),
);

export interface RequirementRule {
  item: RequirementItem;
  required: boolean;
}

export const requirementsInputSchema = z
  .array(z.object({ item: z.enum(RequirementItem), required: z.boolean() }))
  .max(ALL_REQUIREMENT_ITEMS.length)
  .refine((rules) => noDuplicates(rules.map((rule) => rule.item)), "Each item once");

/** Catalogue order, so stored and submitted lists compare and display the same way. */
export function sortRequirements<T extends { item: RequirementItem }>(rules: readonly T[]): T[] {
  return [...rules].sort((a, b) => ALL_REQUIREMENT_ITEMS.indexOf(a.item) - ALL_REQUIREMENT_ITEMS.indexOf(b.item));
}

export function sameRequirements(a: readonly RequirementRule[], b: readonly RequirementRule[]): boolean {
  const key = (rules: readonly RequirementRule[]) =>
    sortRequirements(rules)
      .map((rule) => `${rule.item}:${rule.required}`)
      .join(",");
  return key(a) === key(b);
}

/** Frozen like the criteria: once anyone has applied, every applicant must have faced the same list. */
export function requirementsLocked(state: { status: IntakeStatus; applicationCount: number }): boolean {
  return state.status === "COMPLETED" || state.applicationCount > 0;
}

/** Parses a stored or submitted value; null when it no longer fits the item's schema. */
export function parseInfoAnswer(item: InfoItem, value: unknown): unknown {
  const parsed = INFO_ITEM_SCHEMAS[item].safeParse(value);
  return parsed.success ? parsed.data : null;
}

export interface SubmissionInput {
  requirements: readonly RequirementRule[];
  /** Raw answers from the apply form, keyed by item. `null` leaves an optional item blank. */
  submitted: Readonly<Record<string, unknown>>;
  /** The applicant's saved answers, used for any item the form did not send. */
  profileAnswers: Readonly<Partial<Record<InfoItem, unknown>>>;
  /** The applicant's current (not superseded) document of each kind. */
  documentIds: Readonly<Partial<Record<DocumentKind, string>>>;
}

export type SubmissionResult =
  | {
      ok: true;
      answers: { item: InfoItem; value: unknown }[];
      documents: { item: DocumentItem; documentId: string }[];
      /** Submitted items whose value differs from the profile: written back to it. */
      writeBack: InfoItem[];
    }
  /** Keys that are not information items of this intake. */
  | { ok: false; error: "unexpected"; items: string[] }
  | { ok: false; error: "invalid"; items: InfoItem[] }
  | { ok: false; error: "missing"; items: RequirementItem[] };

/**
 * What an application stores for the intake's requirements. The server's authority: the apply
 * form pre-fills from the profile, but everything is checked again here.
 */
export function resolveSubmission(input: SubmissionInput): SubmissionResult {
  const byItem = new Map(input.requirements.map((rule) => [rule.item, rule]));

  const unexpected = Object.keys(input.submitted).filter((key) => {
    const rule = byItem.get(key as RequirementItem);
    return !rule || isDocumentItem(rule.item);
  });
  if (unexpected.length > 0) return { ok: false, error: "unexpected", items: unexpected.sort() };

  const invalid: InfoItem[] = [];
  const missing: RequirementItem[] = [];
  const answers: { item: InfoItem; value: unknown }[] = [];
  const documents: { item: DocumentItem; documentId: string }[] = [];
  const writeBack: InfoItem[] = [];

  for (const rule of sortRequirements(input.requirements)) {
    const { item } = rule;
    if (isDocumentItem(item)) {
      const documentId = input.documentIds[DOCUMENT_ITEM_KIND[item]];
      if (documentId) documents.push({ item, documentId });
      else if (rule.required) missing.push(item);
      continue;
    }

    const sent = Object.hasOwn(input.submitted, item);
    let value: unknown = null;
    if (sent && input.submitted[item] !== null) {
      value = parseInfoAnswer(item, input.submitted[item]);
      if (value === null) {
        invalid.push(item);
        continue;
      }
      const saved = parseInfoAnswer(item, input.profileAnswers[item]);
      if (JSON.stringify(saved) !== JSON.stringify(value)) writeBack.push(item);
    } else if (!sent) {
      value = parseInfoAnswer(item, input.profileAnswers[item]);
    }

    if (value !== null) answers.push({ item, value });
    else if (rule.required) missing.push(item);
  }

  if (invalid.length > 0) return { ok: false, error: "invalid", items: invalid };
  if (missing.length > 0) return { ok: false, error: "missing", items: missing };
  return { ok: true, answers, documents, writeBack };
}
