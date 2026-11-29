import { messages } from "@/lib/messages/en";
import type { DraftOf } from "@/lib/requirement-drafts";
import { LICENCE_CLASSES } from "@/lib/requirements";

const text = messages.requirements;

export function LicenceClassFields({
  idPrefix,
  draft,
  onChange,
  error,
}: {
  idPrefix: string;
  draft: DraftOf<"DRIVING_LICENCE_CLASS">;
  onChange: (draft: DraftOf<"DRIVING_LICENCE_CLASS">) => void;
  error: (field: string) => string | undefined;
}) {
  const toggle = (licenceClass: string, on: boolean) =>
    onChange({
      ...draft,
      // Kept in the catalogue's order, so the saved value does not depend on click order
      classes: LICENCE_CLASSES.filter((value) => (value === licenceClass ? on : draft.classes.includes(value))),
    });
  const errorText = error("classes");
  const errorId = errorText ? `${idPrefix}-classes-error` : undefined;
  return (
    <fieldset aria-describedby={errorId}>
      <legend className="text-sm font-semibold">{text.fields.licenceClasses}</legend>
      <div className="mt-2 flex flex-wrap gap-x-6 gap-y-3">
        {LICENCE_CLASSES.map((value) => (
          <label key={value} className="flex items-center gap-2 font-semibold">
            <input
              type="checkbox"
              checked={draft.classes.includes(value)}
              onChange={(event) => toggle(value, event.target.checked)}
              className="h-5 w-5 accent-(--accent)"
            />
            {value}
          </label>
        ))}
      </div>
      {errorText && (
        <p id={errorId} className="mt-1 text-sm font-semibold text-(--danger)">
          {errorText}
        </p>
      )}
    </fieldset>
  );
}
