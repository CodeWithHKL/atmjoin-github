import Image from "next/image";
import type { BranchInfo } from "./data";

// Intro paragraph beside a photo card
export function BranchOverview({ branch: b }: { branch: BranchInfo }) {
  return (
    <section className="px-6 py-16 sm:px-8 lg:px-12 lg:py-20">
      <div className="mx-auto grid max-w-7xl items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <div>
          <h2 className="font-(family-name:--font-rajdhani) text-4xl font-bold uppercase leading-none tracking-tight sm:text-5xl lg:text-6xl">
            {`About the ${b.name}`}
          </h2>
          <p className="mt-6 max-w-xl text-lg leading-relaxed sm:text-xl">{b.overview}</p>
        </div>

        <div className="relative isolate aspect-[4/3] overflow-hidden bg-(--on-light)">
          <Image
            src={b.overviewImage}
            alt={b.overviewAlt}
            fill
            sizes="(min-width: 1024px) 50vw, 100vw"
            style={{ objectPosition: b.overviewPosition }}
            className="-z-20 object-cover"
          />
          <div className="absolute inset-0 -z-10 bg-gradient-to-t from-(--on-light)/60 via-transparent to-transparent" />
          <div
            className="absolute inset-x-0 bottom-0 h-1.5"
            style={{ backgroundColor: b.accent }}
          />
        </div>
      </div>
    </section>
  );
}
