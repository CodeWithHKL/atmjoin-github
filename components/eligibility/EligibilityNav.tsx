import Link from "next/link";
import { ELIGIBILITY_PAGES } from "./data";

// Side navigation across the five Eligibility pages: sticky list on desktop, chip row on mobile
export function EligibilityNav({ current }: { current: string }) {
  return (
    <nav aria-label="Eligibility pages" className="lg:sticky lg:top-28 lg:self-start">
      <p className="mb-3 hidden font-(family-name:--font-rajdhani) text-sm font-bold uppercase tracking-widest text-(--muted) lg:block">
        Eligibility
      </p>
      <ul className="flex flex-wrap gap-2 lg:flex-col lg:gap-0 lg:border-l lg:border-(--line)">
        {ELIGIBILITY_PAGES.map((p) => {
          const active = p.href === current;
          return (
            <li key={p.href}>
              <Link
                href={p.href}
                aria-current={active ? "page" : undefined}
                className={`block border px-3.5 py-1.5 text-sm font-semibold transition-colors lg:-ml-px lg:border-0 lg:border-l-4 lg:px-4 lg:py-2.5 lg:text-base ${
                  active
                    ? "border-(--fg) bg-(--fg) text-(--bg) lg:border-l-(--accent) lg:bg-transparent lg:text-(--fg)"
                    : "border-(--line) hover:border-(--fg) lg:border-l-transparent lg:hover:bg-(--sub)"
                }`}
              >
                {p.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
