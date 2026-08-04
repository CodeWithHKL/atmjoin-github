import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { TRACKS } from "../careers/tracks";

// Where the requirements change: one compact card per track, pointing at that track's page
export function TrackDifferences() {
  return (
    <section className="border-t border-(--line) bg-(--sub) px-6 py-16 sm:px-8 lg:px-12 lg:py-20">
      <div className="mx-auto max-w-7xl">
        <header className="mb-10 max-w-3xl">
          <h2 className="font-(family-name:--font-rajdhani) text-4xl font-bold uppercase leading-none tracking-tight sm:text-5xl lg:text-6xl">
            What changes by track
          </h2>
          <p className="mt-4 text-base text-(--muted) sm:text-lg">
            The requirements above apply to everyone. Your track adds its own entry level and
            conditions.
          </p>
        </header>

        <ul className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {TRACKS.map((t) => {
            const Icon = t.icon;
            return (
              <li
                key={t.id}
                className="nd-track-card flex flex-col border border-(--line) bg-(--bg) p-6"
              >
                <span className="flex h-12 w-12 items-center justify-center bg-(--accent) text-(--on-accent)">
                  <Icon size={22} aria-hidden />
                </span>
                <h3 className="mt-5 font-(family-name:--font-rajdhani) text-4xl font-bold uppercase tracking-tight">
                  {t.name}
                </h3>
                <p className="mt-2 flex-1 text-sm text-(--muted) sm:text-base">{`Entry level: ${t.entry}`}</p>
                <Link
                  href={`/eligibility/${t.id}`}
                  className="nd-btn-wipe nd-btn-solid mt-6 flex w-full items-center justify-between font-(family-name:--font-rajdhani)"
                >
                  <span>{`View ${t.name} requirements`}</span>
                  <ArrowRight size={18} aria-hidden className="relative" />
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
