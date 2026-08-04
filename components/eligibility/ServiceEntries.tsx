import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BRANCHES } from "../branches/data";
import type { TrackEligibility } from "./trackRequirements";

// What the track looks like in each service, with links to the branch page and its intakes for the track
export function ServiceEntries({
  trackId,
  trackName,
  services,
}: {
  trackId: string;
  trackName: string;
  services: TrackEligibility["services"];
}) {
  return (
    <section className="border-t border-(--line) bg-(--sub) px-6 py-16 sm:px-8 lg:px-12 lg:py-20">
      <div className="mx-auto max-w-7xl">
        <header className="mb-10 max-w-3xl">
          <h2 className="font-(family-name:--font-rajdhani) text-4xl font-bold uppercase leading-none tracking-tight sm:text-5xl lg:text-6xl">
            {`${trackName} entry by service`}
          </h2>
          <p className="mt-4 text-base text-(--muted) sm:text-lg">
            Each service sets some of its own conditions. Check the intake you apply to.
          </p>
        </header>

        <ul className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {BRANCHES.map((b) => (
            <li
              key={b.slug}
              className="flex flex-col border border-(--line) border-t-4 bg-(--bg) p-6"
              style={{ borderTopColor: b.accent }}
            >
              <div className="flex items-center gap-4">
                <Image
                  src={b.logo.src}
                  alt=""
                  width={b.logo.width}
                  height={b.logo.height}
                  className="h-14 w-auto"
                />
                <h3 className="font-(family-name:--font-rajdhani) text-4xl font-bold uppercase tracking-tight">
                  {b.name}
                </h3>
              </div>
              <p className="mt-4 flex-1 text-sm text-(--muted) sm:text-base">{services[b.slug]}</p>
              <p className="mt-3 text-xs font-bold uppercase tracking-wider text-(--muted)">
                Service-specific conditions: to be confirmed by ATM
              </p>
              <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold">
                <Link
                  href={`/careers/intakes?branch=${b.slug}&track=${trackId}`}
                  className="inline-flex items-center gap-1.5 underline decoration-(--muted) underline-offset-4 transition-colors hover:decoration-(--fg)"
                >
                  {`${b.name} ${trackName} intakes`}
                  <ArrowRight size={14} aria-hidden />
                </Link>
                <Link
                  href={`/branches/${b.slug}`}
                  className="inline-flex items-center gap-1.5 underline decoration-(--muted) underline-offset-4 transition-colors hover:decoration-(--fg)"
                >
                  {`About the ${b.name}`}
                  <ArrowRight size={14} aria-hidden />
                </Link>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
