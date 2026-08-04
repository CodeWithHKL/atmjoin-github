import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { APPLY_STEPS } from "./applyData";
import type { ApplyStep } from "./applyData";

// Vertical timeline: a line runs down the numbers, one card per step. Defaults to the How to apply steps.
export function ApplySteps({
  steps = APPLY_STEPS,
  title = "Step by step",
  intro = "From choosing an intake to following your progress.",
  id,
  tone = "shaded",
}: {
  steps?: ApplyStep[];
  title?: string;
  intro?: string;
  id?: string;
  tone?: "shaded" | "plain";
}) {
  return (
    <section
      id={id}
      className={`scroll-mt-24 border-t border-(--line) px-6 py-16 sm:px-8 lg:px-12 lg:py-20 ${
        tone === "shaded" ? "bg-(--sub)" : ""
      }`}
    >
      <div className="mx-auto max-w-4xl">
        <header className="mb-10">
          <h2 className="font-(family-name:--font-rajdhani) text-4xl font-bold uppercase leading-none tracking-tight sm:text-5xl lg:text-6xl">
            {title}
          </h2>
          <p className="mt-4 text-base text-(--muted) sm:text-lg">{intro}</p>
        </header>

        <ol>
          {steps.map((s, i) => {
            const last = i === steps.length - 1;
            return (
              <li key={s.title} className="relative flex gap-5 pb-8 last:pb-0 sm:gap-6">
                {!last && (
                  <span
                    aria-hidden
                    className="absolute left-6 top-12 h-[calc(100%-3rem)] w-0.5 bg-(--line)"
                  />
                )}
                <span className="relative z-10 flex h-12 w-12 shrink-0 items-center justify-center bg-(--accent) font-(family-name:--font-rajdhani) text-2xl font-bold text-(--on-accent)">
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1 border border-(--line) bg-(--bg) p-5 sm:p-6">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <h3 className="font-(family-name:--font-rajdhani) text-2xl font-bold uppercase leading-tight tracking-tight">
                      {s.title}
                    </h3>
                    {s.tbc && (
                      <span className="border border-(--line) px-2 py-0.5 text-xs font-bold uppercase tracking-wider text-(--muted)">
                        To be confirmed by ATM
                      </span>
                    )}
                  </div>
                  <p className="mt-2 text-sm text-(--muted) sm:text-base">{s.text}</p>
                  {s.link && (
                    <Link
                      href={s.link.href}
                      className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold underline decoration-(--muted) underline-offset-4 transition-colors hover:decoration-(--fg)"
                    >
                      {s.link.label}
                      <ArrowRight size={14} aria-hidden />
                    </Link>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
