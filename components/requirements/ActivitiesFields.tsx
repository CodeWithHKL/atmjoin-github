import { TextField } from "@/components/auth/TextField";
import { messages } from "@/lib/messages/en";
import type { ActivityRow, DraftOf } from "@/lib/requirement-drafts";
import { ACTIVITY_LEVELS } from "@/lib/requirements";
import { SelectField } from "./SelectField";

const text = messages.requirements;
const LEVEL_OPTIONS = ACTIVITY_LEVELS.map((level) => ({ value: level, label: text.activityLevel[level] }));

export function ActivitiesFields({
  idPrefix,
  draft,
  onChange,
  error,
}: {
  idPrefix: string;
  draft: DraftOf<"SPORTS_COCURRICULAR">;
  onChange: (draft: DraftOf<"SPORTS_COCURRICULAR">) => void;
  error: (field: string) => string | undefined;
}) {
  const setRow = (key: string, change: Partial<ActivityRow>) =>
    onChange({ ...draft, activities: draft.activities.map((row) => (row.key === key ? { ...row, ...change } : row)) });
  const activitiesError = error("activities");

  return (
    <div className="space-y-4">
      <ul className="space-y-3">
        {draft.activities.map((row, position) => (
          <li key={row.key} className="grid items-end gap-3 sm:grid-cols-[1fr_11rem_auto]">
            <TextField
              id={`${idPrefix}-activity-${row.key}`}
              label={`${text.fields.activity} ${position + 1}`}
              value={row.activity}
              onChange={(event) => setRow(row.key, { activity: event.target.value })}
            />
            <SelectField
              id={`${idPrefix}-level-${row.key}`}
              label={`${text.fields.level} ${position + 1}`}
              value={row.level}
              options={LEVEL_OPTIONS}
              onChange={(level) => setRow(row.key, { level })}
            />
            <button
              type="button"
              onClick={() =>
                onChange({ ...draft, activities: draft.activities.filter((entry) => entry.key !== row.key) })
              }
              disabled={draft.activities.length === 1}
              className="nd-sub pb-3 text-sm font-semibold disabled:opacity-50"
            >
              {text.fields.removeActivity(row.activity)}
            </button>
          </li>
        ))}
      </ul>
      {activitiesError && <p className="text-sm font-semibold text-(--danger)">{activitiesError}</p>}
      <button
        type="button"
        onClick={() =>
          onChange({
            ...draft,
            activities: [...draft.activities, { key: crypto.randomUUID(), activity: "", level: "" }],
          })
        }
        disabled={draft.activities.length >= 10}
        className="nd-btn-wipe font-(family-name:--font-rajdhani) disabled:opacity-60"
      >
        <span>{text.fields.addActivity}</span>
      </button>
    </div>
  );
}
