import { TextField } from "@/components/auth/TextField";
import { messages } from "@/lib/messages/en";
import type { DraftOf } from "@/lib/requirement-drafts";
import { RELATIONSHIPS } from "@/lib/requirements";
import { SelectField } from "./SelectField";

const text = messages.requirements;

export function NextOfKinFields({
  idPrefix,
  draft,
  onChange,
  error,
}: {
  idPrefix: string;
  draft: DraftOf<"NEXT_OF_KIN">;
  onChange: (draft: DraftOf<"NEXT_OF_KIN">) => void;
  error: (field: string) => string | undefined;
}) {
  return (
    <div className="space-y-4">
      <TextField
        id={`${idPrefix}-name`}
        label={text.fields.name}
        value={draft.name}
        onChange={(event) => onChange({ ...draft, name: event.target.value })}
        error={error("name")}
        autoComplete="off"
      />
      <SelectField
        id={`${idPrefix}-relationship`}
        label={text.fields.relationship}
        value={draft.relationship}
        options={RELATIONSHIPS.map((value) => ({ value, label: text.relationship[value] }))}
        onChange={(relationship) => onChange({ ...draft, relationship })}
        error={error("relationship")}
      />
      <TextField
        id={`${idPrefix}-phone`}
        type="tel"
        label={text.fields.phone}
        value={draft.phone}
        onChange={(event) => onChange({ ...draft, phone: event.target.value })}
        error={error("phone")}
        autoComplete="off"
      />
    </div>
  );
}
