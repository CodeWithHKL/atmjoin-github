import type { ComponentProps, ReactNode } from "react";

export const fieldClass =
  "mt-1.5 w-full border border-(--line) bg-(--bg) px-3 py-3 text-base text-(--fg) placeholder:text-(--muted) aria-[invalid=true]:border-(--danger) disabled:cursor-not-allowed disabled:text-(--muted)";

// "glass" is for fields on the glass card of the login and signup pages
export const glassFieldClass =
  "mt-1.5 w-full rounded-lg border border-(--glass-field-border) bg-(--glass-field) px-3 py-3 text-base text-(--glass-fg) placeholder:text-(--glass-muted) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--accent) aria-[invalid=true]:border-(--glass-danger)";

const TONE = {
  default: { label: "", field: fieldClass, hint: "text-(--muted)", error: "text-(--danger)" },
  glass: {
    label: "text-(--glass-fg)",
    field: glassFieldClass,
    hint: "text-(--glass-muted)",
    error: "text-(--glass-danger)",
  },
} as const;

export function TextField({
  label,
  labelAddon,
  hint,
  error,
  tone = "default",
  id,
  ...input
}: {
  label: string;
  labelAddon?: ReactNode;
  hint?: string;
  error?: string;
  tone?: keyof typeof TONE;
} & ComponentProps<"input">) {
  const style = TONE[tone];
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  return (
    <div>
      <label htmlFor={id} className={`block text-sm font-semibold ${style.label}`}>
        {label}
        {labelAddon}
      </label>
      <input
        id={id}
        aria-describedby={[hintId, errorId].filter(Boolean).join(" ") || undefined}
        aria-invalid={error ? true : undefined}
        className={style.field}
        {...input}
      />
      {hint && (
        <p id={hintId} className={`mt-1 text-sm ${style.hint}`}>
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className={`mt-1 text-sm font-semibold ${style.error}`}>
          {error}
        </p>
      )}
    </div>
  );
}
