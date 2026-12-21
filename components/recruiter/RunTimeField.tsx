import type { ReactNode } from "react";
import { fieldClass } from "@/components/auth/TextField";
import { messages } from "@/lib/messages/en";

const text = messages.recruiter.runTimeField;

const MINUTES = Array.from({ length: 60 }, (_, minute) => String(minute));
const SECONDS = Array.from({ length: 60 }, (_, second) => String(second).padStart(2, "0"));

// The value is "minutes:seconds". A part not chosen yet stays blank, so an incomplete time fails validation.
export function RunTimeField({
  id,
  label,
  labelAddon,
  value,
  onChange,
  disabled,
  error,
}: {
  id: string;
  label: string;
  labelAddon?: ReactNode;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  error?: string;
}) {
  const [minutes = "", seconds = ""] = value.split(":");
  const errorId = error ? `${id}-error` : undefined;
  const parts = [
    // Keep a stored time of an hour or more selectable
    {
      key: "minutes",
      name: text.minutes,
      chosen: minutes,
      options: minutes === "" || MINUTES.includes(minutes) ? MINUTES : [...MINUTES, minutes],
      next: (part: string) => `${part}:${seconds}`,
    },
    {
      key: "seconds",
      name: text.seconds,
      chosen: seconds,
      options: SECONDS,
      next: (part: string) => `${minutes}:${part}`,
    },
  ];
  return (
    <fieldset aria-describedby={errorId}>
      <legend className="text-sm font-semibold">
        {label}
        {labelAddon}
      </legend>
      <div className="grid grid-cols-2 gap-3">
        {parts.map(({ key, name, chosen, options, next }) => (
          <div key={key} className="mt-1.5">
            <label htmlFor={`${id}-${key}`} className="block text-sm text-(--muted)">
              {name}
            </label>
            <select
              id={`${id}-${key}`}
              value={chosen}
              onChange={(event) => onChange(next(event.target.value))}
              disabled={disabled}
              aria-invalid={error ? true : undefined}
              className={fieldClass}
            >
              {chosen === "" && <option value="">{text.choose}</option>}
              {options.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>
        ))}
      </div>
      {error && (
        <p id={errorId} className="mt-1 text-sm font-semibold text-(--danger)">
          {error}
        </p>
      )}
    </fieldset>
  );
}
