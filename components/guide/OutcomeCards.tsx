import { OUTCOMES } from "./offersData";

// The three possible results, each an anchor to its section below
export function OutcomeCards() {
  return (
    <section className="px-6 py-12 sm:px-8 lg:px-12 lg:py-16">
      <div className="mx-auto max-w-7xl">
        <header className="mb-8 max-w-3xl">
          <h2 className="font-(family-name:--font-rajdhani) text-4xl font-bold uppercase leading-none tracking-tight sm:text-5xl lg:text-6xl">
            Three possible results
          </h2>
          <p className="mt-4 text-base text-(--muted) sm:text-lg">
            Here is what each one means and what you do next.
          </p>
        </header>

        <ul className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {OUTCOMES.map((o) => {
            const Icon = o.icon;
            return (
              <li key={o.id}>
                <a
                  href={`#${o.id}`}
                  className="nd-track-card flex h-full flex-col border border-(--line) border-t-4 border-t-(--accent) bg-(--bg) p-6"
                >
                  <span className="flex h-12 w-12 items-center justify-center bg-(--accent) text-(--on-accent)">
                    <Icon size={22} aria-hidden />
                  </span>
                  <h3 className="mt-5 font-(family-name:--font-rajdhani) text-3xl font-bold uppercase leading-none tracking-tight">
                    {o.title}
                  </h3>
                  <p className="mt-3 flex-1 text-sm text-(--muted) sm:text-base">{o.text}</p>
                  <p className="mt-4 text-sm font-semibold">{o.action}</p>
                </a>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
