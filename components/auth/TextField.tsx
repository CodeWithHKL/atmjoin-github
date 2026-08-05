import type { ComponentProps } from "react";

export function TextField({
  label,
  hint,
  id,
  ...input
}: { label: string; hint?: string } & ComponentProps<"input">) {
  const hintId = hint ? `${id}-hint` : undefined;
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold">
        {label}
      </label>
      <input
        id={id}
        aria-describedby={hintId}
        className="mt-1.5 w-full border border-(--line) bg-(--bg) px-3 py-3 text-base text-(--fg) placeholder:text-(--muted)"
        {...input}
      />
      {hint && (
        <p id={hintId} className="mt-1 text-sm text-(--muted)">
          {hint}
        </p>
      )}
    </div>
  );
}
