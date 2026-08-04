import { BENEFIT_GROUPS } from "./data";

// "On this page" list: sticky on desktop, a wrapping chip row on mobile. Plain anchor links, no client JS.
// Defaults to the benefit groups; other pages pass their own sections.
export function BenefitsNav({
  items = BENEFIT_GROUPS.map((g) => ({ id: g.id, title: g.title })),
}: {
  items?: { id: string; title: string }[];
}) {
  return (
    <nav aria-label="On this page" className="lg:sticky lg:top-28 lg:self-start">
      <p className="mb-3 hidden font-(family-name:--font-rajdhani) text-sm font-bold uppercase tracking-widest text-(--muted) lg:block">
        On this page
      </p>
      <ul className="flex flex-wrap gap-2 lg:flex-col lg:gap-0 lg:border-l lg:border-(--line)">
        {items.map((g) => (
          <li key={g.id}>
            <a
              href={`#${g.id}`}
              className="block border border-(--line) px-3.5 py-1.5 text-sm font-semibold transition-colors hover:border-(--fg) lg:-ml-px lg:border-0 lg:border-l-4 lg:border-l-transparent lg:px-4 lg:py-2.5 lg:text-base lg:hover:border-l-(--accent) lg:hover:bg-(--sub)"
            >
              {g.title}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
