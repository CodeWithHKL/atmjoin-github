import type { ComponentProps } from "react";

export const fieldClass =
  "mt-1.5 w-full border border-(--line) bg-(--bg) px-3 py-3 text-base text-(--fg) placeholder:text-(--muted) aria-[invalid=true]:border-(--danger)";

export function TextField({
  label,
  hint,
  error,
  id,
  ...input
}: { label: string; hint?: string; error?: string } & ComponentProps<"input">) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold">
        {label}
      </label>
      <input
        id={id}
        aria-describedby={[hintId, errorId].filter(Boolean).join(" ") || undefined}
        aria-invalid={error ? true : undefined}
        className={fieldClass}
        {...input}
      />
      {hint && (
        <p id={hintId} className="mt-1 text-sm text-(--muted)">
          {hint}
        </p>
      )}
      {error && (
        <p id={errorId} className="mt-1 text-sm font-semibold text-(--danger)">
          {error}
        </p>
      )}
    </div>
  );
}
