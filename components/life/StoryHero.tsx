import Image from "next/image";
import Link from "next/link";
import type { BranchInfo } from "../branches/data";
import type { Story } from "./stories";
import { RevealHeading } from "@/components/site/RevealHeading";

// Like the branch hero: the photo behind, the colour bar of the service along the bottom, then who they are and
// their own line
export function StoryHero({
  story,
  branch,
  quote,
}: {
  story: Story;
  branch: BranchInfo;
  quote: string;
}) {
  return (
    <section className="relative isolate flex min-h-[32rem] items-end overflow-hidden bg-(--on-light) text-(--on-dark) lg:min-h-[40rem]">
      <Image
        src={story.image}
        alt={story.alt}
        fill
        priority
        sizes="100vw"
        style={{ objectPosition: story.position }}
        className="-z-20 object-cover"
      />
      <div className="absolute inset-0 -z-10 bg-(--on-light)/45" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-(--on-light) via-(--on-light)/40 to-(--on-light)/10" />
      <div
        className="absolute inset-x-0 bottom-0 h-1.5"
        style={{ backgroundColor: branch.accent }}
      />

      <div className="mx-auto w-full max-w-7xl px-6 pb-14 pt-24 sm:px-8 lg:px-12 lg:pb-20">
        <nav aria-label="Breadcrumb" className="text-sm text-(--on-dark)/80">
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <Link href="/" className="nd-sub hover:text-(--on-dark)">
                Home
              </Link>
            </li>
            <li aria-hidden>/</li>
            <li>
              <Link href="/life-in-atm" className="nd-sub hover:text-(--on-dark)">
                Life in ATM
              </Link>
            </li>
            <li aria-hidden>/</li>
            <li>
              <Link href="/life-in-atm/stories" className="nd-sub hover:text-(--on-dark)">
                People stories
              </Link>
            </li>
            <li aria-hidden>/</li>
            <li aria-current="page" className="text-(--on-dark)">
              {story.name}
            </li>
          </ol>
        </nav>

        <div className="mt-6 flex items-center gap-5">
          <Image
            src={branch.logo.src}
            alt=""
            width={branch.logo.width}
            height={branch.logo.height}
            priority
            className="h-16 w-auto drop-shadow-[0_2px_8px_var(--shadow-logo)] sm:h-20"
          />
          <div>
            <p className="font-(family-name:--font-rajdhani) text-sm font-bold uppercase tracking-widest text-(--on-dark)/80">
              {`${branch.name} (${branch.abbr})`}
            </p>
            <RevealHeading
              as="h1"
              className="font-(family-name:--font-rajdhani) text-6xl font-bold uppercase leading-none tracking-tight sm:text-7xl lg:text-8xl"
              text={story.name}
            />
          </div>
        </div>

        <p className="mt-4 font-(family-name:--font-rajdhani) text-2xl font-bold uppercase tracking-tight sm:text-3xl">
          {story.role}
        </p>
        <blockquote className="mt-6 max-w-2xl text-lg leading-relaxed text-(--on-dark)/90 sm:text-xl">
          &ldquo;{quote}&rdquo;
        </blockquote>
      </div>
    </section>
  );
}
