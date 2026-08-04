import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BEFORE_YOU_START } from "./applyData";

export function BeforeYouStart() {
  return (
    <section className="px-6 py-16 sm:px-8 lg:px-12 lg:py-20">
      <div className="mx-auto max-w-7xl">
        <header className="mb-10 max-w-3xl">
          <h2 className="font-(family-name:--font-rajdhani) text-4xl font-bold uppercase leading-none tracking-tight sm:text-5xl lg:text-6xl">
            Before you start
          </h2>
          <p className="mt-4 text-base text-(--muted) sm:text-lg">
            Three things to do first, so applying goes smoothly.
          </p>
        </header>

        <ul className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {BEFORE_YOU_START.map((b) => {
            const Icon = b.icon;
            return (
              <li key={b.title}>
                <Link
                  href={b.href}
                  className="nd-track-card group flex h-full items-center gap-4 border border-(--line) bg-(--bg) p-5"
                >
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center bg-(--accent) text-(--on-accent)">
                    <Icon size={22} aria-hidden />
                  </span>
                  <span className="flex-1">
                    <span className="block font-(family-name:--font-rajdhani) text-2xl font-bold uppercase leading-none tracking-tight">
                      {b.title}
                    </span>
                    <span className="mt-1 block text-sm text-(--muted)">{b.text}</span>
                  </span>
                  <ArrowRight
                    size={20}
                    aria-hidden
                    className="shrink-0 transition-transform group-hover:translate-x-1"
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
