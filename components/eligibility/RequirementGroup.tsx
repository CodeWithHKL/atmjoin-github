import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import type { RequirementGroupData } from "./data";

// A heading and a checklist of requirements; rows that still need a real figure say so
// variant "advice" shows plain ticks instead of the yellow requirement marks, for tips that are not rules
export function RequirementGroup({
  group: g,
  variant = "requirement",
}: {
  group: RequirementGroupData;
  variant?: "requirement" | "advice";
}) {
  return (
    <section
      id={g.id}
      className="scroll-mt-28 border-t border-(--line) py-8 first:border-t-0 first:pt-0"
    >
      <h2 className="font-(family-name:--font-rajdhani) text-3xl font-bold uppercase leading-none tracking-tight sm:text-4xl">
        {g.title}
      </h2>
      <ul className="mt-5 space-y-3">
        {g.items.map((r) => (
          <li
            key={r.label}
            className="flex items-start gap-4 border border-(--line) bg-(--bg) p-4 sm:p-5"
          >
            {variant === "advice" ? (
              <Check size={20} className="mt-0.5 shrink-0 text-(--muted)" aria-hidden />
            ) : (
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center bg-(--accent) text-(--on-accent)">
                <Check size={16} aria-hidden />
              </span>
            )}
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <h3 className="font-(family-name:--font-rajdhani) text-xl font-bold uppercase tracking-tight">
                  {r.label}
                </h3>
                {r.tbc && (
                  <span className="border border-(--line) px-2 py-0.5 text-xs font-bold uppercase tracking-wider text-(--muted)">
                    To be confirmed by ATM
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm text-(--muted) sm:text-base">{r.text}</p>
              {r.more && (
                <Link
                  href={r.more.href}
                  className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold underline decoration-(--muted) underline-offset-4 transition-colors hover:decoration-(--fg)"
                >
                  {r.more.label}
                  <ArrowRight size={14} aria-hidden />
                </Link>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
