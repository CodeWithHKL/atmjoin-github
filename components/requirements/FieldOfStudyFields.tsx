import { TextField } from "@/components/auth/TextField";
import { messages } from "@/lib/messages/en";
import type { DraftOf } from "@/lib/requirement-drafts";

const text = messages.requirements;

export function FieldOfStudyFields({
  idPrefix,
  draft,
  onChange,
  error,
}: {
  idPrefix: string;
  draft: DraftOf<"FIELD_OF_STUDY">;
  onChange: (draft: DraftOf<"FIELD_OF_STUDY">) => void;
  error: (field: string) => string | undefined;
}) {
  return (
    <div className="space-y-4">
      <TextField
        id={`${idPrefix}-field`}
        label={text.fields.field}
        value={draft.field}
        onChange={(event) => onChange({ ...draft, field: event.target.value })}
        error={error("field")}
      />
      <TextField
        id={`${idPrefix}-institution`}
        label={text.fields.institution}
        value={draft.institution}
        onChange={(event) => onChange({ ...draft, institution: event.target.value })}
        error={error("institution")}
      />
      <TextField
        id={`${idPrefix}-graduationYear`}
        type="number"
        inputMode="numeric"
        label={text.fields.graduationYear}
        value={draft.graduationYear}
        onChange={(event) => onChange({ ...draft, graduationYear: event.target.value })}
        error={error("graduationYear")}
      />
    </div>
  );
}
