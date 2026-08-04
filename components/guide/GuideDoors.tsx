import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { GUIDE_DOORS } from "./data";

// The five Guide pages as cards
export function GuideDoors() {
  return (
    <section className="border-t border-(--line) bg-(--sub) px-6 py-16 sm:px-8 lg:px-12 lg:py-20">
      <div className="mx-auto max-w-7xl">
        <header className="mb-10 max-w-3xl">
          <h2 className="font-(family-name:--font-rajdhani) text-4xl font-bold uppercase leading-none tracking-tight sm:text-5xl lg:text-6xl">
            In the Guide
          </h2>
          <p className="mt-4 text-base text-(--muted) sm:text-lg">
            Everything you need, one page at a time.
          </p>
        </header>

        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {GUIDE_DOORS.map((d) => {
            const Icon = d.icon;
            return (
              <li key={d.title}>
                <Link
                  href={d.href}
                  className="nd-track-card group flex h-full flex-col border border-(--line) bg-(--bg) p-5"
                >
                  <span className="flex h-12 w-12 items-center justify-center bg-(--accent) text-(--on-accent)">
                    <Icon size={22} aria-hidden />
                  </span>
                  <h3 className="mt-5 font-(family-name:--font-rajdhani) text-2xl font-bold uppercase leading-tight tracking-tight">
                    {d.title}
                  </h3>
                  <p className="mt-2 flex-1 text-sm text-(--muted)">{d.text}</p>
                  <ArrowRight
                    size={18}
                    aria-hidden
                    className="mt-4 transition-transform group-hover:translate-x-1"
                  />
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
