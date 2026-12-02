import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { STAGES as STEPS } from "../process/stages";
import { RevealHeading } from "./RevealHeading";
import { SectionBackdrop } from "./SectionBackdrop";

// Vertical on mobile (line runs down the left), horizontal from md up (line runs across at marker height)
export function ProcessStepper() {
  return (
    <section className="relative isolate overflow-hidden border-t border-(--line) bg-(--band-navy) px-6 py-20 text-(--on-dark) sm:px-8 lg:px-12">
      <SectionBackdrop src="/bands/how-it-works.jpg" focus="50% 40%" tone="navy" />
      <div className="mx-auto max-w-7xl">
        <header className="mb-12 max-w-3xl">
          <RevealHeading
            className="font-(family-name:--font-rajdhani) text-4xl font-bold uppercase leading-none tracking-tight sm:text-5xl lg:text-6xl"
            text="How it works"
          />
          <p className="mt-4 text-base text-(--on-dark)/75 sm:text-lg">
            When you apply for an intake, you will go through a set of phases. Every application
            follows the same five stages, in the same order.
          </p>
        </header>

        <ol className="flex flex-col md:grid md:grid-cols-5">
          {STEPS.map((s, i) => {
            const Icon = s.icon;
            const last = i === STEPS.length - 1;
            return (
              <li
                key={s.title}
                className="relative flex gap-5 pb-10 last:pb-0 md:block md:pb-0 md:pr-6"
              >
                {!last && (
                  <span
                    aria-hidden
                    className="absolute left-6 top-14 bottom-0 w-px bg-(--on-dark)/30 md:bottom-auto md:left-14 md:right-4 md:top-6 md:h-px md:w-auto"
                  />
                )}
                <span className="relative flex h-12 w-12 shrink-0 items-center justify-center bg-(--accent) text-(--on-accent)">
                  <Icon size={22} aria-hidden />
                </span>
                <div className="md:mt-5">
                  <p className="font-(family-name:--font-rajdhani) text-sm font-bold uppercase tracking-widest text-(--on-dark)/75">
                    Stage {i + 1}
                  </p>
                  <h3 className="mt-1 font-(family-name:--font-rajdhani) text-2xl font-bold uppercase tracking-tight sm:text-3xl">
                    {s.title}
                  </h3>
                  <p className="mt-1 text-sm text-(--on-dark)/75 sm:text-base">{s.text}</p>
                </div>
              </li>
            );
          })}
        </ol>

        <div className="mt-14 flex flex-col items-center gap-6 border-t border-(--on-dark)/25 pt-10 text-center">
          <p className="max-w-2xl text-base sm:text-lg">
            Assessments are done in person, and results are entered by recruiters. You can follow
            your progress under My applications.
          </p>
          <Link
            href="/guide/five-stages"
            className="nd-btn-wipe inline-flex items-center gap-3 font-(family-name:--font-rajdhani) sm:px-10"
          >
            <span>Read the five stages</span>
            <ArrowRight size={18} aria-hidden className="relative" />
          </Link>
        </div>
      </div>
    </section>
  );
}
