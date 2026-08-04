import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BASICS } from "./data";

// The requirements every applicant meets, in one line each; the detail is on the General requirements page
export function EligibilityBasics() {
  return (
    <section className="px-6 py-16 sm:px-8 lg:px-12 lg:py-20">
      <div className="mx-auto max-w-7xl">
        <header className="mb-10 max-w-3xl">
          <h2 className="font-(family-name:--font-rajdhani) text-4xl font-bold uppercase leading-none tracking-tight sm:text-5xl lg:text-6xl">
            The basics
          </h2>
          <p className="mt-4 text-base text-(--muted) sm:text-lg">
            What every applicant needs, whichever track you choose.
          </p>
        </header>

        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {BASICS.map((b) => {
            const Icon = b.icon;
            return (
              <li
                key={b.id}
                className="flex items-start gap-4 border border-(--line) bg-(--bg) p-5"
              >
                <span className="flex h-11 w-11 shrink-0 items-center justify-center bg-(--accent) text-(--on-accent)">
                  <Icon size={20} aria-hidden />
                </span>
                <div>
                  <h3 className="font-(family-name:--font-rajdhani) text-xl font-bold uppercase leading-tight tracking-tight">
                    {b.title}
                  </h3>
                  <p className="mt-1 text-sm text-(--muted) sm:text-base">{b.text}</p>
                </div>
              </li>
            );
          })}
        </ul>

        <div className="mt-8">
          <Link
            href="/eligibility/general"
            className="nd-btn-wipe inline-flex items-center gap-3 font-(family-name:--font-rajdhani) sm:px-8"
          >
            <span>See all general requirements</span>
            <ArrowRight size={18} aria-hidden className="relative" />
          </Link>
        </div>
      </div>
    </section>
  );
}
