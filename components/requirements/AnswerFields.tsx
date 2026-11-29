"use client";

import { messages } from "@/lib/messages/en";
import type { AnswerDraft } from "@/lib/requirement-drafts";
import { ActivitiesFields } from "./ActivitiesFields";
import { DeclarationsFields } from "./DeclarationsFields";
import { FieldOfStudyFields } from "./FieldOfStudyFields";
import { LicenceClassFields } from "./LicenceClassFields";
import { MaritalStatusFields } from "./MaritalStatusFields";
import { NextOfKinFields } from "./NextOfKinFields";
import { SpmResultsFields } from "./SpmResultsFields";

function assertNever(value: never): never {
  throw new Error(`Unhandled item: ${String(value)}`);
}

/**
 * The inputs for one catalogue information item, used by the profile page and the apply form.
 * `invalid` lists the fields the schema rejected; their messages show under each.
 */
export function AnswerFields({
  idPrefix,
  draft,
  onChange,
  invalid,
}: {
  idPrefix: string;
  draft: AnswerDraft;
  onChange: (draft: AnswerDraft) => void;
  invalid: readonly string[];
}) {
  const error = (field: string) =>
    invalid.includes(field) ? messages.requirements.fieldErrors[draft.item]?.[field] : undefined;
  const shared = { idPrefix, error };

  switch (draft.item) {
    case "NEXT_OF_KIN":
      return <NextOfKinFields {...shared} draft={draft} onChange={onChange} />;
    case "MARITAL_STATUS":
      return <MaritalStatusFields {...shared} draft={draft} onChange={onChange} />;
    case "SPM_RESULTS":
      return <SpmResultsFields {...shared} draft={draft} onChange={onChange} />;
    case "FIELD_OF_STUDY":
      return <FieldOfStudyFields {...shared} draft={draft} onChange={onChange} />;
    case "DRIVING_LICENCE_CLASS":
      return <LicenceClassFields {...shared} draft={draft} onChange={onChange} />;
    case "DECLARATIONS":
      return <DeclarationsFields {...shared} draft={draft} onChange={onChange} />;
    case "SPORTS_COCURRICULAR":
      return <ActivitiesFields {...shared} draft={draft} onChange={onChange} />;
    default:
      return assertNever(draft);
  }
}
