import { INFO_ITEM_SCHEMAS, type InfoAnswer, type InfoItem } from "@/lib/requirements";

/**
 * What an answer form holds while someone types: text as typed, checkboxes as booleans, list rows
 * with a stable key. Turned into the catalogue value only on save, where the schema decides.
 */
export interface SubjectRow {
  key: string;
  subject: string;
  grade: string;
}

export interface ActivityRow {
  key: string;
  activity: string;
  level: string;
}

export type AnswerDraft =
  | { item: "NEXT_OF_KIN"; name: string; relationship: string; phone: string }
  | { item: "MARITAL_STATUS"; status: string }
  | { item: "SPM_RESULTS"; year: string; subjects: SubjectRow[] }
  | { item: "FIELD_OF_STUDY"; field: string; institution: string; graduationYear: string }
  | { item: "DRIVING_LICENCE_CLASS"; classes: string[] }
  | {
      item: "DECLARATIONS";
      criminalRecord: boolean;
      drugInvolvement: boolean;
      bankruptcy: boolean;
      chronicIllness: boolean;
      details: string;
      truthful: boolean;
    }
  | { item: "SPORTS_COCURRICULAR"; activities: ActivityRow[] };

export type DraftOf<I extends InfoItem> = Extract<AnswerDraft, { item: I }>;

function assertNever(value: never): never {
  throw new Error(`Unhandled item: ${String(value)}`);
}

// An empty box becomes NaN, which the schema rejects on that field
const toNumber = (value: string) => (value.trim() === "" ? Number.NaN : Number(value));

// Field ids use these keys, so they must be the same on the server and in the browser to avoid a hydration mismatch
const startingRowKey = (position: number) => `row-${position + 1}`;

/** A blank draft, or one filled from a saved value. */
export function valueToDraft(item: InfoItem, value: unknown): AnswerDraft {
  const parsed = value === null || value === undefined ? null : INFO_ITEM_SCHEMAS[item].safeParse(value);
  const saved = parsed?.success ? parsed.data : null;
  switch (item) {
    case "NEXT_OF_KIN": {
      const v = saved as InfoAnswer<"NEXT_OF_KIN"> | null;
      return { item, name: v?.name ?? "", relationship: v?.relationship ?? "", phone: v?.phone ?? "" };
    }
    case "MARITAL_STATUS": {
      const v = saved as InfoAnswer<"MARITAL_STATUS"> | null;
      return { item, status: v?.status ?? "" };
    }
    case "SPM_RESULTS": {
      const v = saved as InfoAnswer<"SPM_RESULTS"> | null;
      const subjects = v?.subjects.map((entry, position) => ({ key: startingRowKey(position), subject: entry.subject, grade: entry.grade })) ?? [];
      return { item, year: v ? String(v.year) : "", subjects: subjects.length > 0 ? subjects : [{ key: startingRowKey(0), subject: "", grade: "" }] };
    }
    case "FIELD_OF_STUDY": {
      const v = saved as InfoAnswer<"FIELD_OF_STUDY"> | null;
      return { item, field: v?.field ?? "", institution: v?.institution ?? "", graduationYear: v ? String(v.graduationYear) : "" };
    }
    case "DRIVING_LICENCE_CLASS": {
      const v = saved as InfoAnswer<"DRIVING_LICENCE_CLASS"> | null;
      return { item, classes: v ? [...v.classes] : [] };
    }
    case "DECLARATIONS": {
      const v = saved as InfoAnswer<"DECLARATIONS"> | null;
      return {
        item,
        criminalRecord: v?.criminalRecord ?? false,
        drugInvolvement: v?.drugInvolvement ?? false,
        bankruptcy: v?.bankruptcy ?? false,
        chronicIllness: v?.chronicIllness ?? false,
        details: v?.details ?? "",
        // Never pre-ticked: the applicant confirms the answers are true each time they give them
        truthful: false,
      };
    }
    case "SPORTS_COCURRICULAR": {
      const v = saved as InfoAnswer<"SPORTS_COCURRICULAR"> | null;
      const activities = v?.activities.map((entry, position) => ({ key: startingRowKey(position), activity: entry.activity, level: entry.level })) ?? [];
      return { item, activities: activities.length > 0 ? activities : [{ key: startingRowKey(0), activity: "", level: "" }] };
    }
    default:
      return assertNever(item);
  }
}

/** The value to send. Not validated here: the schema on the server is the authority. */
export function draftToValue(draft: AnswerDraft): unknown {
  switch (draft.item) {
    case "NEXT_OF_KIN":
      return { name: draft.name, relationship: draft.relationship, phone: draft.phone };
    case "MARITAL_STATUS":
      return { status: draft.status };
    case "SPM_RESULTS":
      return {
        year: toNumber(draft.year),
        // Wholly empty rows are the spare row the form adds; they are not answers
        subjects: draft.subjects
          .filter((row) => row.subject.trim() !== "" || row.grade !== "")
          .map((row) => ({ subject: row.subject, grade: row.grade })),
      };
    case "FIELD_OF_STUDY":
      return { field: draft.field, institution: draft.institution, graduationYear: toNumber(draft.graduationYear) };
    case "DRIVING_LICENCE_CLASS":
      return { classes: draft.classes };
    case "DECLARATIONS": {
      const details = draft.details.trim();
      return {
        criminalRecord: draft.criminalRecord,
        drugInvolvement: draft.drugInvolvement,
        bankruptcy: draft.bankruptcy,
        chronicIllness: draft.chronicIllness,
        details: details === "" ? null : details,
        truthful: draft.truthful,
      };
    }
    case "SPORTS_COCURRICULAR":
      return {
        activities: draft.activities
          .filter((row) => row.activity.trim() !== "" || row.level !== "")
          .map((row) => ({ activity: row.activity, level: row.level })),
      };
    default:
      return assertNever(draft);
  }
}

/** Nothing typed or ticked: an optional item left like this is sent as "not answered". */
export function isDraftEmpty(draft: AnswerDraft): boolean {
  switch (draft.item) {
    case "NEXT_OF_KIN":
      return draft.name.trim() === "" && draft.relationship === "" && draft.phone.trim() === "";
    case "MARITAL_STATUS":
      return draft.status === "";
    case "SPM_RESULTS":
      return draft.year.trim() === "" && draft.subjects.every((row) => row.subject.trim() === "" && row.grade === "");
    case "FIELD_OF_STUDY":
      return draft.field.trim() === "" && draft.institution.trim() === "" && draft.graduationYear.trim() === "";
    case "DRIVING_LICENCE_CLASS":
      return draft.classes.length === 0;
    case "DECLARATIONS":
      return (
        !draft.criminalRecord &&
        !draft.drugInvolvement &&
        !draft.bankruptcy &&
        !draft.chronicIllness &&
        draft.details.trim() === "" &&
        !draft.truthful
      );
    case "SPORTS_COCURRICULAR":
      return draft.activities.every((row) => row.activity.trim() === "" && row.level === "");
    default:
      return assertNever(draft);
  }
}

/** Top-level fields of the item that fail its schema, for showing the message under each. */
export function draftErrors(draft: AnswerDraft): string[] {
  const result = INFO_ITEM_SCHEMAS[draft.item].safeParse(draftToValue(draft));
  if (result.success) return [];
  return [...new Set(result.error.issues.map((issue) => String(issue.path[0] ?? "")))].filter(Boolean);
}
