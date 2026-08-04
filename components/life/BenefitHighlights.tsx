import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BENEFIT_HIGHLIGHTS } from "./data";

export function BenefitHighlights() {
  return (
    <section className="px-6 py-16 sm:px-8 lg:px-12 lg:py-20">
      <div className="mx-auto max-w-7xl">
        <header className="mb-10 max-w-3xl">
          <h2 className="font-(family-name:--font-rajdhani) text-4xl font-bold uppercase leading-none tracking-tight sm:text-5xl lg:text-6xl">
            What you get
          </h2>
          <p className="mt-4 text-base text-(--muted) sm:text-lg">
            Serving is a career, with support for you and your family.
          </p>
        </header>

        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {BENEFIT_HIGHLIGHTS.map((b) => {
            const Icon = b.icon;
            return (
              <li key={b.id}>
                <Link
                  href={`/life-in-atm/benefits#${b.id}`}
                  className="nd-track-card flex h-full flex-col border border-(--line) bg-(--bg) p-6"
                >
                  <span className="flex h-12 w-12 items-center justify-center bg-(--accent) text-(--on-accent)">
                    <Icon size={22} aria-hidden />
                  </span>
                  <h3 className="mt-5 font-(family-name:--font-rajdhani) text-2xl font-bold uppercase leading-tight tracking-tight">
                    {b.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-(--muted) sm:text-base">
                    {b.text}
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>

        <div className="mt-8">
          <Link
            href="/life-in-atm/benefits"
            className="nd-btn-wipe nd-btn-solid inline-flex items-center gap-3 font-(family-name:--font-rajdhani) sm:px-8"
          >
            <span>See all benefits</span>
            <ArrowRight size={18} aria-hidden className="relative" />
          </Link>
        </div>
      </div>
    </section>
  );
}
