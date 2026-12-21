import Link from "next/link";

export interface ChipOption {
  id: string;
  label: string;
  /** A CSS colour (a token) the chip fills with when selected, with white text. Without one it fills with the text colour. */
  colour?: string;
}

// Plain links, so filtering works without client JS and every view has a shareable URL
export function FilterChips({
  label,
  options,
  activeId,
  hrefFor,
  hideLabel = false,
}: {
  label: string;
  options: ChipOption[];
  activeId: string;
  hrefFor: (id: string) => string;
  /** Keeps the label for screen readers only. */
  hideLabel?: boolean;
}) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
      <p
        className={
          hideLabel
            ? "sr-only"
            : "w-20 shrink-0 font-(family-name:--font-rajdhani) text-sm font-bold uppercase tracking-widest text-(--muted)"
        }
      >
        {label}
      </p>
      <ul className="flex flex-wrap gap-2">
        {options.map((option) => {
          const active = option.id === activeId;
          const fill =
            active && option.colour
              ? {
                  backgroundColor: option.colour,
                  borderColor: option.colour,
                  color: "var(--on-dark)",
                }
              : undefined;
          return (
            <li key={option.id || "all"}>
              <Link
                href={hrefFor(option.id)}
                aria-current={active ? "true" : undefined}
                style={fill}
                className={`inline-block border px-3.5 py-1.5 text-sm font-semibold transition-colors ${
                  active
                    ? fill
                      ? ""
                      : "border-(--fg) bg-(--fg) text-(--bg)"
                    : "border-(--line) hover:border-(--fg)"
                }`}
              >
                {option.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
