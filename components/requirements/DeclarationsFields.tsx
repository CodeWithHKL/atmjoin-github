import { fieldClass } from "@/components/auth/TextField";
import { messages } from "@/lib/messages/en";
import type { DraftOf } from "@/lib/requirement-drafts";

const text = messages.requirements;

const QUESTIONS = ["criminalRecord", "drugInvolvement", "bankruptcy", "chronicIllness"] as const;

export function DeclarationsFields({
  idPrefix,
  draft,
  onChange,
  error,
}: {
  idPrefix: string;
  draft: DraftOf<"DECLARATIONS">;
  onChange: (draft: DraftOf<"DECLARATIONS">) => void;
  error: (field: string) => string | undefined;
}) {
  const detailsError = error("details");
  const truthfulError = error("truthful");
  return (
    <div className="space-y-4">
      {QUESTIONS.map((question) => (
        <label key={question} className="flex items-start gap-3">
          <input
            type="checkbox"
            checked={draft[question]}
            onChange={(event) => onChange({ ...draft, [question]: event.target.checked })}
            className="mt-0.5 h-5 w-5 shrink-0 accent-(--accent)"
          />
          <span>{text.declaration[question]}</span>
        </label>
      ))}
      <div>
        <label htmlFor={`${idPrefix}-details`} className="block text-sm font-semibold">
          {text.declaration.details}
        </label>
        <textarea
          id={`${idPrefix}-details`}
          rows={3}
          value={draft.details}
          onChange={(event) => onChange({ ...draft, details: event.target.value })}
          aria-invalid={detailsError ? true : undefined}
          aria-describedby={detailsError ? `${idPrefix}-details-error` : undefined}
          className={fieldClass}
        />
        {detailsError && (
          <p id={`${idPrefix}-details-error`} className="mt-1 text-sm font-semibold text-(--danger)">
            {detailsError}
          </p>
        )}
      </div>
      <div>
        <label className="flex items-start gap-3 font-semibold">
          <input
            type="checkbox"
            checked={draft.truthful}
            onChange={(event) => onChange({ ...draft, truthful: event.target.checked })}
            aria-invalid={truthfulError ? true : undefined}
            aria-describedby={truthfulError ? `${idPrefix}-truthful-error` : undefined}
            className="mt-0.5 h-5 w-5 shrink-0 accent-(--accent)"
          />
          <span>{text.declaration.truthful}</span>
        </label>
        {truthfulError && (
          <p id={`${idPrefix}-truthful-error`} className="mt-1 text-sm font-semibold text-(--danger)">
            {truthfulError}
          </p>
        )}
      </div>
    </div>
  );
}
