import { messages } from "@/lib/messages/en";
import type { DraftOf } from "@/lib/requirement-drafts";
import { MARITAL_STATUSES } from "@/lib/requirements";
import { SelectField } from "./SelectField";

const text = messages.requirements;

export function MaritalStatusFields({
  idPrefix,
  draft,
  onChange,
  error,
}: {
  idPrefix: string;
  draft: DraftOf<"MARITAL_STATUS">;
  onChange: (draft: DraftOf<"MARITAL_STATUS">) => void;
  error: (field: string) => string | undefined;
}) {
  return (
    <SelectField
      id={`${idPrefix}-status`}
      label={text.fields.maritalStatus}
      value={draft.status}
      options={MARITAL_STATUSES.map((value) => ({ value, label: text.maritalStatus[value] }))}
      onChange={(status) => onChange({ ...draft, status })}
      error={error("status")}
    />
  );
}
