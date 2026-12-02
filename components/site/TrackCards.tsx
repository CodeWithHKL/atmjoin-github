import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { TRACKS } from "../careers/tracks";
import { RevealHeading } from "./RevealHeading";

export function TrackCards() {
  return (
    <section
      id="tracks"
      className="scroll-mt-24 border-t border-(--line) px-6 py-20 sm:px-8 lg:px-12"
    >
      <div className="mx-auto max-w-7xl">
        <header className="mb-10 max-w-3xl">
          <RevealHeading
            className="font-(family-name:--font-rajdhani) text-4xl font-bold uppercase leading-none tracking-tight sm:text-5xl lg:text-6xl"
            text="Choose your track"
          />
          <p className="mt-4 text-base text-(--muted) sm:text-lg">
            Three ways to serve. Pick the track that matches your qualifications, then see the
            intakes open to you.
          </p>
        </header>

        <ul className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {TRACKS.map((t) => {
            const Icon = t.icon;
            return (
              <li
                key={t.id}
                className="nd-track-card group flex flex-col border border-(--line) bg-(--bg)"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-(--on-light)">
                  <Image
                    src={t.image}
                    alt={t.alt}
                    fill
                    sizes="(min-width: 768px) 33vw, 100vw"
                    style={{ objectPosition: t.position }}
                    className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-(--on-light)/50 to-transparent" />
                  <span className="absolute left-4 top-4 flex h-9 w-9 items-center justify-center bg-(--accent) text-(--on-accent)">
                    <Icon size={18} aria-hidden />
                  </span>
                </div>

                <div className="flex flex-1 flex-col p-6">
                  <h3 className="font-(family-name:--font-rajdhani) text-4xl font-bold uppercase tracking-tight">
                    {t.name}
                  </h3>
                  <p className="mt-2 font-semibold leading-snug">{t.forWho}</p>
                  <p className="mt-3 flex-1 text-sm leading-relaxed text-(--muted) sm:text-base">
                    {t.info}
                  </p>
                  <Link
                    href={`/careers/tracks#${t.id}`}
                    className="nd-btn-wipe nd-btn-solid mt-6 flex w-full items-center justify-between font-(family-name:--font-rajdhani)"
                  >
                    <span>{`View ${t.name} Track`}</span>
                    <ArrowRight size={18} aria-hidden className="relative" />
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
