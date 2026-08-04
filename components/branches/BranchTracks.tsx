import type { CSSProperties } from "react";
import Link from "next/link";
import { ArrowRight, Star, Users, Wrench } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { BranchInfo, TrackName } from "./data";

const TRACK_ICONS: Record<TrackName, LucideIcon> = {
  Officer: Star,
  Enlistment: Users,
  Specialist: Wrench,
};

export function BranchTracks({ branch: b }: { branch: BranchInfo }) {
  const solid = { "--accent": b.accent, "--on-accent": b.onAccent } as CSSProperties;

  return (
    <section className="border-t border-(--line) bg-(--sub) px-6 py-16 sm:px-8 lg:px-12 lg:py-20">
      <div className="mx-auto max-w-7xl">
        <header className="mb-10 max-w-3xl">
          <h2 className="font-(family-name:--font-rajdhani) text-4xl font-bold uppercase leading-none tracking-tight sm:text-5xl lg:text-6xl">
            {`Ways to join the ${b.name}`}
          </h2>
          <p className="mt-4 text-base text-(--muted) sm:text-lg">
            Pick the track that matches your qualifications, then see the intakes open to you.
          </p>
        </header>

        <ul className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {b.tracks.map((t) => {
            const Icon = TRACK_ICONS[t];
            return (
              <li
                key={t}
                className="nd-track-card flex flex-col border border-(--line) bg-(--bg) p-6"
              >
                <span
                  className="flex h-12 w-12 items-center justify-center"
                  style={{ backgroundColor: b.accent, color: b.onAccent }}
                >
                  <Icon size={22} aria-hidden />
                </span>
                <h3 className="mt-5 font-(family-name:--font-rajdhani) text-4xl font-bold uppercase tracking-tight">
                  {t}
                </h3>
                <p className="mt-3 flex-1 text-sm leading-relaxed text-(--muted) sm:text-base">
                  {b.trackNotes[t]}
                </p>
                <Link
                  href={`/careers/intakes?branch=${b.slug}&track=${t.toLowerCase()}`}
                  className="nd-btn-wipe nd-btn-solid mt-6 flex w-full items-center justify-between font-(family-name:--font-rajdhani)"
                  style={solid}
                >
                  <span>{`View ${b.name} ${t} intakes`}</span>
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
