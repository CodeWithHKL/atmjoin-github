import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { STAGES } from "../process/stages";

// The two stages this page covers, taken from the shared list so names and numbers stay in sync
const SHOWN = [STAGES[2], STAGES[3]];

const NOTES: Record<string, string> = {
  Medical: "A doctor checks your health against the standard for your track.",
  Physical: "You take a fitness test and reach the benchmarks for your track.",
};

export function StageCards() {
  return (
    <section className="mb-2">
      <ul className="grid gap-4 sm:grid-cols-2">
        {SHOWN.map((s) => {
          const Icon = s.icon;
          const n = STAGES.indexOf(s) + 1;
          return (
            <li
              key={s.title}
              className="border border-(--line) border-t-4 border-t-(--accent) bg-(--bg) p-5 sm:p-6"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center bg-(--accent) text-(--on-accent)">
                  <Icon size={22} aria-hidden />
                </span>
                <p className="font-(family-name:--font-rajdhani) text-sm font-bold uppercase tracking-widest text-(--muted)">
                  {`Stage ${n}`}
                </p>
              </div>
              <h2 className="mt-3 font-(family-name:--font-rajdhani) text-3xl font-bold uppercase leading-none tracking-tight">
                {s.title}
              </h2>
              <p className="mt-2 text-sm text-(--muted) sm:text-base">{NOTES[s.title]}</p>
              <p className="mt-3 text-xs font-bold uppercase tracking-wider text-(--muted)">
                Pass or fail
              </p>
            </li>
          );
        })}
      </ul>
      <Link
        href="/guide/five-stages"
        className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold underline decoration-(--muted) underline-offset-4 transition-colors hover:decoration-(--fg) sm:text-base"
      >
        Read the five stages
        <ArrowRight size={16} aria-hidden />
      </Link>
    </section>
  );
}
