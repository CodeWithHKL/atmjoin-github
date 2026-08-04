import { STAGES } from "../process/stages";

// The five stages in one row, each an anchor to its section
export function StagesOverview() {
  return (
    <section className="px-6 pt-12 sm:px-8 lg:px-12 lg:pt-16">
      <ol className="mx-auto grid max-w-7xl grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {STAGES.map((s, i) => {
          const Icon = s.icon;
          return (
            <li key={s.title}>
              <a
                href={`#${s.title.toLowerCase()}`}
                className="nd-track-card flex h-full items-center gap-3 border border-(--line) border-t-4 border-t-(--accent) bg-(--bg) p-4"
              >
                <span className="font-(family-name:--font-rajdhani) text-4xl font-bold leading-none text-(--accent)">
                  {i + 1}
                </span>
                <span className="font-(family-name:--font-rajdhani) text-xl font-bold uppercase leading-tight tracking-tight">
                  {s.title}
                </span>
                <Icon size={18} aria-hidden className="ml-auto shrink-0 text-(--muted)" />
              </a>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
