import { DAY_STEPS } from "./fitness";

export function DaySteps() {
  return (
    <section className="border-t border-(--line) py-8">
      <h2 className="font-(family-name:--font-rajdhani) text-3xl font-bold uppercase leading-none tracking-tight sm:text-4xl">
        On the day
      </h2>
      <ol className="mt-5 space-y-4">
        {DAY_STEPS.map((s, i) => (
          <li key={s.title} className="flex gap-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center bg-(--accent) font-(family-name:--font-rajdhani) text-xl font-bold text-(--on-accent)">
              {i + 1}
            </span>
            <div>
              <h3 className="font-(family-name:--font-rajdhani) text-xl font-bold uppercase tracking-tight">
                {s.title}
              </h3>
              <p className="mt-0.5 text-sm text-(--muted) sm:text-base">{s.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
