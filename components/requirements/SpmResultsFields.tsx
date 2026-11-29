import { TextField } from "@/components/auth/TextField";
import { messages } from "@/lib/messages/en";
import type { DraftOf, SubjectRow } from "@/lib/requirement-drafts";
import { SPM_GRADES } from "@/lib/requirements";
import { SelectField } from "./SelectField";

const text = messages.requirements;
const GRADE_OPTIONS = SPM_GRADES.map((grade) => ({ value: grade, label: grade }));

export function SpmResultsFields({
  idPrefix,
  draft,
  onChange,
  error,
}: {
  idPrefix: string;
  draft: DraftOf<"SPM_RESULTS">;
  onChange: (draft: DraftOf<"SPM_RESULTS">) => void;
  error: (field: string) => string | undefined;
}) {
  const setRow = (key: string, change: Partial<SubjectRow>) =>
    onChange({ ...draft, subjects: draft.subjects.map((row) => (row.key === key ? { ...row, ...change } : row)) });
  const subjectsError = error("subjects");

  return (
    <div className="space-y-4">
      <TextField
        id={`${idPrefix}-year`}
        type="number"
        inputMode="numeric"
        label={text.fields.spmYear}
        value={draft.year}
        onChange={(event) => onChange({ ...draft, year: event.target.value })}
        error={error("year")}
      />
      <ul className="space-y-3">
        {draft.subjects.map((row, position) => (
          <li key={row.key} className="grid items-end gap-3 sm:grid-cols-[1fr_8rem_auto]">
            <TextField
              id={`${idPrefix}-subject-${row.key}`}
              label={`${text.fields.subject} ${position + 1}`}
              value={row.subject}
              onChange={(event) => setRow(row.key, { subject: event.target.value })}
            />
            <SelectField
              id={`${idPrefix}-grade-${row.key}`}
              label={`${text.fields.grade} ${position + 1}`}
              value={row.grade}
              options={GRADE_OPTIONS}
              onChange={(grade) => setRow(row.key, { grade })}
            />
            <button
              type="button"
              onClick={() => onChange({ ...draft, subjects: draft.subjects.filter((entry) => entry.key !== row.key) })}
              disabled={draft.subjects.length === 1}
              className="nd-sub pb-3 text-sm font-semibold disabled:opacity-50"
            >
              {text.fields.removeSubject(row.subject)}
            </button>
          </li>
        ))}
      </ul>
      {subjectsError && <p className="text-sm font-semibold text-(--danger)">{subjectsError}</p>}
      <button
        type="button"
        onClick={() =>
          onChange({ ...draft, subjects: [...draft.subjects, { key: crypto.randomUUID(), subject: "", grade: "" }] })
        }
        disabled={draft.subjects.length >= 15}
        className="nd-btn-wipe font-(family-name:--font-rajdhani) disabled:opacity-60"
      >
        <span>{text.fields.addSubject}</span>
      </button>
    </div>
  );
}
