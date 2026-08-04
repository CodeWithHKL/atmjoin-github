import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BRANCHES } from "../branches/data";
import type { Story } from "./stories";

// Same look as the branch cards: white wipe button that also fills when the whole card is hovered
const WHITE_BTN = { "--bc": "var(--on-dark)", "--bt": "var(--on-light)" } as CSSProperties;

const SERVICE: Record<Story["branch"], string> = {
  army: "Army",
  navy: "Navy",
  "air-force": "Air Force",
};

// "tile" = small card with its own fixed shape, for grids that don't use the 1 + 3 layout
// "poster" = tall card for the stories page grid, with a service label
export function StoryCard({
  story,
  featured = false,
  tile = false,
  poster = false,
}: {
  story: Story;
  featured?: boolean;
  tile?: boolean;
  poster?: boolean;
}) {
  const big = featured;
  const branch = BRANCHES.find((b) => b.slug === story.branch);
  return (
    <li
      className={`nd-branch-card group relative isolate flex flex-col justify-end overflow-hidden bg-(--on-light) text-(--on-dark) ${
        poster
          ? "aspect-[4/5]"
          : tile
            ? "aspect-[16/9] sm:aspect-[16/8]"
            : featured
              ? "aspect-[4/5] md:row-span-3 md:aspect-auto"
              : "aspect-[16/9] sm:aspect-[16/7] md:aspect-auto"
      }`}
    >
      <Image
        src={story.image}
        alt={story.alt}
        fill
        sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
        style={{ objectPosition: story.position }}
        className="-z-20 object-cover transition-transform duration-700 ease-out group-hover:scale-105"
      />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-(--on-light) via-(--on-light)/55 to-transparent to-75%" />

      {poster && branch && (
        <Image
          src={branch.logo.src}
          alt={SERVICE[story.branch]}
          width={branch.logo.width}
          height={branch.logo.height}
          className="absolute left-4 top-4 h-16 w-auto drop-shadow-[0_2px_8px_var(--shadow-logo)] sm:h-20"
        />
      )}

      <div className={big ? "p-6 sm:p-8" : "p-5 sm:p-6"}>
        <h3
          className={`font-(family-name:--font-rajdhani) font-bold uppercase leading-none tracking-tight ${
            big ? "text-5xl sm:text-6xl" : "text-3xl sm:text-4xl"
          }`}
        >
          {story.name}
        </h3>
        <p
          className={`mt-2 font-(family-name:--font-rajdhani) font-bold uppercase tracking-widest text-(--accent) ${
            big ? "text-base sm:text-lg" : "text-sm"
          }`}
        >
          {story.role}
        </p>
        {story.quote && !tile && !poster && (
          <blockquote className="mt-4 max-w-md text-base leading-relaxed text-(--on-dark)/90 sm:text-lg">
            &ldquo;{story.quote}&rdquo;
          </blockquote>
        )}
        <Link
          href={`/life-in-atm/stories/${story.slug}`}
          className={`nd-branch-btn group/btn flex items-center justify-between gap-6 font-(family-name:--font-rajdhani) font-bold uppercase tracking-wider ${
            big
              ? "mt-6 w-full px-5 py-4 text-sm sm:w-72 sm:text-base"
              : "mt-4 w-full px-4 py-3 text-sm sm:w-60"
          }`}
          style={WHITE_BTN}
        >
          <span>Read their stories</span>
          <ArrowRight
            size={18}
            className="transition-transform group-hover/btn:translate-x-1"
            aria-hidden
          />
        </Link>
      </div>
    </li>
  );
}
