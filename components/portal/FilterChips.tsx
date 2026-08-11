import Link from "next/link";

// Plain links, so filtering works without client JS and every view has a shareable URL
export function FilterChips({
  label,
  options,
  activeId,
  hrefFor,
}: {
  label: string;
  options: { id: string; label: string }[];
  activeId: string;
  hrefFor: (id: string) => string;
}) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
      <p className="w-20 shrink-0 font-(family-name:--font-rajdhani) text-sm font-bold uppercase tracking-widest text-(--muted)">
        {label}
      </p>
      <ul className="flex flex-wrap gap-2">
        {options.map((option) => {
          const active = option.id === activeId;
          return (
            <li key={option.id || "all"}>
              <Link
                href={hrefFor(option.id)}
                aria-current={active ? "true" : undefined}
                className={`inline-block border px-3.5 py-1.5 text-sm font-semibold transition-colors ${
                  active
                    ? "border-(--fg) bg-(--fg) text-(--bg)"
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
