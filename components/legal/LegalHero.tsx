import Link from "next/link";
import type { ReactNode } from "react";

// The dark title band of the footer pages (breadcrumb Home / title), like the guide pages' bands
export function LegalHero({
  title,
  intro,
  children,
}: {
  title: string;
  intro: string;
  /** Extra lines under the intro. */
  children?: ReactNode;
}) {
  return (
    <section className="border-b border-(--band-edge) bg-(--band) px-6 py-16 text-(--on-dark) sm:px-8 sm:py-20 lg:px-12">
      <div className="mx-auto max-w-7xl">
        <nav aria-label="Breadcrumb" className="text-sm text-(--on-dark)/70">
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <Link href="/" className="nd-sub hover:text-(--on-dark)">
                Home
              </Link>
            </li>
            <li aria-hidden>/</li>
            <li aria-current="page" className="text-(--on-dark)">
              {title}
            </li>
          </ol>
        </nav>
        <h1 className="mt-6 font-(family-name:--font-rajdhani) text-5xl font-bold uppercase leading-none tracking-tight sm:text-6xl lg:text-7xl">
          {title}
        </h1>
        <p className="mt-4 max-w-2xl text-base text-(--on-dark)/80 sm:text-lg">{intro}</p>
        {children}
      </div>
    </section>
  );
}
