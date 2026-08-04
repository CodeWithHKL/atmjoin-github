import type { ReactNode } from "react";
import { Check } from "lucide-react";
import type { BenefitGroupData } from "./data";

const TRACK_LABELS = {
  officer: "Officer",
  enlistment: "Enlistment",
  specialist: "Specialist",
} as const;

// A heading, a one-line intro and a list of benefits. children render under the list (used for the pay scale).
export function BenefitGroup({
  group: g,
  children,
}: {
  group: BenefitGroupData;
  children?: ReactNode;
}) {
  return (
    <section
      id={g.id}
      className="scroll-mt-28 border-t border-(--line) py-8 first:border-t-0 first:pt-0"
    >
      <h2 className="font-(family-name:--font-rajdhani) text-3xl font-bold uppercase leading-none tracking-tight sm:text-4xl">
        {g.title}
      </h2>
      <p className="mt-3 max-w-xl text-(--muted)">{g.intro}</p>

      <ul className="mt-5 space-y-3">
        {g.items.map((b) => (
          <li
            key={b.label}
            className="flex items-start gap-4 border border-(--line) bg-(--bg) p-4 sm:p-5"
          >
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center bg-(--accent) text-(--on-accent)">
              <Check size={16} aria-hidden />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <h3 className="font-(family-name:--font-rajdhani) text-xl font-bold uppercase tracking-tight">
                  {b.label}
                </h3>
                {b.appliesTo && (
                  <span className="bg-(--fg) px-2 py-0.5 text-xs font-bold uppercase tracking-wider text-(--bg)">
                    {b.appliesTo.map((t) => TRACK_LABELS[t]).join(" / ")}
                  </span>
                )}
                {b.tbc && (
                  <span className="border border-(--line) px-2 py-0.5 text-xs font-bold uppercase tracking-wider text-(--muted)">
                    To be confirmed by ATM
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm text-(--muted) sm:text-base">{b.text}</p>
            </div>
          </li>
        ))}
      </ul>

      {children}
    </section>
  );
}
