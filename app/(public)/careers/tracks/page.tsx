import type { Metadata } from "next";
import Link from "next/link";
import { FindYourFit } from "@/components/site/FindYourFit";
import { TrackSection } from "@/components/careers/TrackSection";
import { TrackCompare } from "@/components/careers/TrackCompare";
import { TRACKS } from "@/components/careers/tracks";
import { RevealHeading } from "@/components/site/RevealHeading";

export const metadata: Metadata = { title: "Tracks | ATM Join" };

export default function TracksPage() {
  return (
    <>
      <section className="border-b border-(--band-edge) bg-(--band) px-6 py-16 text-(--on-dark) sm:px-8 sm:py-20 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <nav aria-label="Breadcrumb" className="text-sm text-(--on-dark)/70">
            <ol className="flex items-center gap-2">
              <li>
                <Link href="/" className="nd-sub hover:text-(--on-dark)">
                  Home
                </Link>
              </li>
              <li aria-hidden>/</li>
              <li>
                <Link href="/careers" className="nd-sub hover:text-(--on-dark)">
                  Careers
                </Link>
              </li>
              <li aria-hidden>/</li>
              <li aria-current="page" className="text-(--on-dark)">
                Tracks
              </li>
            </ol>
          </nav>
          <RevealHeading
            as="h1"
            className="mt-6 font-(family-name:--font-rajdhani) text-5xl font-bold uppercase leading-none tracking-tight sm:text-6xl lg:text-7xl"
            text="Tracks"
          />
          <p className="mt-4 max-w-2xl text-base text-(--on-dark)/80 sm:text-lg">
            Three ways to serve. See what each track involves, how a career grows, and which one
            suits you.
          </p>

          <ul className="mt-8 flex flex-wrap gap-3">
            {TRACKS.map((t) => (
              <li key={t.id}>
                <a
                  href={`#${t.id}`}
                  className="inline-flex items-center gap-2 border border-(--on-dark)/40 px-4 py-2 font-(family-name:--font-rajdhani) text-lg font-bold uppercase tracking-wide hover:border-(--on-dark) hover:bg-(--on-dark) hover:text-(--on-light)"
                >
                  {t.name}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {TRACKS.map((t, i) => (
        <TrackSection key={t.id} track={t} flip={i % 2 === 1} />
      ))}
      <TrackCompare />

      <FindYourFit />
    </>
  );
}
