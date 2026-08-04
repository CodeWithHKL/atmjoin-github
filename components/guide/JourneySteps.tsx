import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { JOURNEY } from "./data";

// Six steps from first click to result: stacked on mobile, a row of cards from lg
export function JourneySteps() {
  return (
    <section className="px-6 py-16 sm:px-8 lg:px-12 lg:py-20">
      <div className="mx-auto max-w-7xl">
        <header className="mb-10 max-w-3xl">
          <h2 className="font-(family-name:--font-rajdhani) text-4xl font-bold uppercase leading-none tracking-tight sm:text-5xl lg:text-6xl">
            Your application journey
          </h2>
          <p className="mt-4 text-base text-(--muted) sm:text-lg">
            Six steps, from your first click to the result.
          </p>
        </header>

        <ol className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6">
          {JOURNEY.map((s, i) => {
            const Icon = s.icon;
            return (
              <li key={s.title}>
                <Link
                  href={s.href}
                  className="nd-track-card group flex h-full flex-col border border-(--line) border-t-4 border-t-(--accent) bg-(--bg) p-5"
                >
                  <span className="flex items-center justify-between">
                    <span className="font-(family-name:--font-rajdhani) text-5xl font-bold leading-none text-(--accent)">
                      {i + 1}
                    </span>
                    <Icon size={22} aria-hidden className="text-(--muted)" />
                  </span>
                  <h3 className="mt-4 font-(family-name:--font-rajdhani) text-2xl font-bold uppercase leading-tight tracking-tight">
                    {s.title}
                  </h3>
                  <p className="mt-2 flex-1 text-sm text-(--muted)">{s.text}</p>
                  <ArrowRight
                    size={18}
                    aria-hidden
                    className="mt-4 transition-transform group-hover:translate-x-1"
                  />
                </Link>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
