import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { StoryCard } from "../life/StoryCard";
import { BRANCH_ONLY, FEATURED, OTHERS } from "../life/stories";
import type { Story } from "../life/stories";
import { RevealHeading } from "./RevealHeading";

export function PeopleStories() {
  return (
    <section className="border-t border-(--line) px-6 py-20 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-7xl">
        <header className="mb-10 max-w-3xl">
          <RevealHeading
            className="font-(family-name:--font-rajdhani) text-4xl font-bold uppercase leading-none tracking-tight sm:text-5xl lg:text-6xl"
            text="People stories"
          />
          <p className="mt-4 text-base text-(--muted) sm:text-lg">
            See what a career could look like.
          </p>
        </header>

        {/* One big card on the left; three cards stack on the right, each a third of the big card's height */}
        <ul className="grid grid-cols-1 gap-6 md:h-[760px] md:grid-cols-2 md:grid-rows-3">
          <StoryCard story={FEATURED} featured />
          {OTHERS.map((s) => (
            <StoryCard key={s.slug} story={s} />
          ))}
        </ul>

        <div className="mt-10 flex justify-center">
          <Link
            href="/life-in-atm/stories"
            className="nd-btn-wipe inline-flex items-center gap-3 font-(family-name:--font-rajdhani) sm:px-10"
          >
            <span>See all people stories</span>
            <ArrowRight size={18} aria-hidden className="relative" />
          </Link>
        </div>
      </div>
    </section>
  );
}

// Stories from one branch, shown as equal poster cards (used on the branch pages)
export function BranchStories({
  branch,
  branchName,
}: {
  branch: Story["branch"];
  branchName: string;
}) {
  const stories = [FEATURED, ...OTHERS, ...BRANCH_ONLY].filter((st) => st.branch === branch);
  if (stories.length === 0) return null;
  return (
    <section className="border-t border-(--line) px-6 py-20 sm:px-8 lg:px-12">
      <div className="mx-auto max-w-7xl">
        <header className="mb-10 max-w-3xl">
          <RevealHeading
            className="font-(family-name:--font-rajdhani) text-4xl font-bold uppercase leading-none tracking-tight sm:text-5xl lg:text-6xl"
            text={`${branchName} people stories`}
          />
          <p className="mt-4 text-base text-(--muted) sm:text-lg">
            See what a career could look like.
          </p>
        </header>

        <ul className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {stories.map((st) => (
            <StoryCard key={st.slug} story={st} tile />
          ))}
        </ul>

        <div className="mt-10 flex justify-center">
          <Link
            href="/life-in-atm/stories"
            className="nd-btn-wipe inline-flex items-center gap-3 font-(family-name:--font-rajdhani) sm:px-10"
          >
            <span>See all people stories</span>
            <ArrowRight size={18} aria-hidden className="relative" />
          </Link>
        </div>
      </div>
    </section>
  );
}
