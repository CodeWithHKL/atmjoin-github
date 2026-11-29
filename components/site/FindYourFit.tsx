import type { CSSProperties } from "react";
import Link from "next/link";
import { ArrowRight, Clock, Info, UserCheck } from "lucide-react";
import type { LucideIcon } from "lucide-react";

const FACTS: { label: string; icon: LucideIcon }[] = [
  { label: "About 2 minutes", icon: Clock },
  { label: "No account needed", icon: UserCheck },
  { label: "Not an assessment", icon: Info },
];

// Outline button colours for the navy band: white outline, yellow wipe on hover. Only --fg changes; the yellow
// comes from the page. Setting a variable to itself ("--accent: var(--accent)") makes it invalid.
const BUTTON_VARS = { "--fg": "var(--on-dark)" } as CSSProperties;

// Full-bleed navy band, the same in light and dark mode so it stands out from the card sections around it
export function FindYourFit() {
  return (
    <section className="bg-(--band-navy) px-6 py-16 text-(--on-dark) sm:px-8 sm:py-20 lg:px-12">
      <div className="mx-auto flex max-w-7xl flex-col gap-10 lg:flex-row lg:items-center lg:justify-between">
        <div className="max-w-3xl">
          <h2 className="font-(family-name:--font-rajdhani) text-4xl font-bold uppercase leading-none tracking-tight sm:text-5xl lg:text-6xl">
            Find your fit
          </h2>
          <p className="mt-4 text-base sm:text-lg">
            Not sure which branch or track suits you? Answer a few quick questions and get a
            suggestion.
          </p>
          <ul className="mt-6 flex flex-wrap gap-2">
            {FACTS.map(({ label, icon: Icon }) => (
              <li
                key={label}
                className="flex items-center gap-2 border border-(--on-dark)/30 px-3 py-1.5 text-sm font-semibold"
              >
                <Icon size={16} aria-hidden />
                {label}
              </li>
            ))}
          </ul>
        </div>

        <div style={BUTTON_VARS} className="shrink-0">
          <Link
            href="/find-your-fit"
            className="nd-btn-wipe inline-flex items-center gap-3 font-(family-name:--font-rajdhani) sm:px-10 sm:py-4 sm:text-base"
          >
            <span>Take the quiz</span>
            <ArrowRight size={18} aria-hidden className="relative" />
          </Link>
        </div>
      </div>
    </section>
  );
}
