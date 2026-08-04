import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { STAGES } from "../process/stages";

// The five application stages (the same list as the home page), each with what it means for this track
export function SelectionSteps({ trackName, notes }: { trackName: string; notes: string[] }) {
  return (
    <section className="border-t border-(--line) py-8">
      <h2 className="font-(family-name:--font-rajdhani) text-3xl font-bold uppercase leading-none tracking-tight sm:text-4xl">
        How selection works
      </h2>
      <p className="mt-3 max-w-xl text-(--muted)">
        Every application follows the same five stages, in the same order. Here is what each one
        means for {trackName.toLowerCase()} applicants.
      </p>
      <ol className="mt-5 space-y-4">
        {STAGES.map((s, i) => (
          <li key={s.title} className="flex gap-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center bg-(--accent) font-(family-name:--font-rajdhani) text-xl font-bold text-(--on-accent)">
              {i + 1}
            </span>
            <div>
              <h3 className="font-(family-name:--font-rajdhani) text-xl font-bold uppercase tracking-tight">
                {s.title}
              </h3>
              <p className="mt-0.5 text-sm text-(--muted) sm:text-base">{notes[i] ?? s.text}</p>
            </div>
          </li>
        ))}
      </ol>
      <Link
        href="/guide/five-stages"
        className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold underline decoration-(--muted) underline-offset-4 transition-colors hover:decoration-(--fg) sm:text-base"
      >
        Read the five stages
        <ArrowRight size={16} aria-hidden />
      </Link>
    </section>
  );
}
