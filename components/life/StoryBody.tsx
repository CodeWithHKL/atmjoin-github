import Link from "next/link";
import { ArrowRight, Info } from "lucide-react";
import type { BranchInfo } from "../branches/data";
import { STORY_SAMPLE_NOTICE } from "./storyDetails";
import type { StoryDetail } from "./storyDetails";

const headingClass =
  "font-(family-name:--font-rajdhani) text-3xl font-bold uppercase tracking-tight text-(--fg) sm:text-4xl";
const nextLinkClass =
  "inline-flex items-center gap-1.5 underline decoration-(--muted) underline-offset-4 hover:decoration-(--fg)";

// One reading column. The sample notice comes first, so nobody takes the story for a real person's.
export function StoryBody({ detail, branch }: { detail: StoryDetail; branch: BranchInfo }) {
  return (
    <section className="px-6 py-12 sm:px-8 lg:px-12 lg:py-16">
      <div className="mx-auto max-w-3xl">
        <p className="flex items-start gap-3 border border-(--line) p-4 text-sm text-(--muted)">
          <Info size={18} className="mt-0.5 shrink-0" aria-hidden />
          <span>{STORY_SAMPLE_NOTICE}</span>
        </p>

        <div className="mt-10 space-y-10 text-(--fg)/90 sm:text-lg">
          <div>
            <h2 className={headingClass}>Why I joined</h2>
            <div className="mt-4 space-y-4">
              {detail.whyIJoined.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          </div>

          <div>
            <h2 className={headingClass}>What my work looks like</h2>
            <div className="mt-4 space-y-4">
              {detail.myWork.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          </div>

          <div className="border-l-4 border-(--accent) pl-5">
            <h2 className={headingClass}>My advice to you</h2>
            <p className="mt-4">{detail.advice}</p>
          </div>
        </div>

        <ul className="mt-12 flex flex-wrap gap-x-8 gap-y-3 border-t border-(--line) pt-8 font-semibold">
          <li>
            <Link href={`/branches/${branch.slug}`} className={nextLinkClass}>
              {`About the ${branch.name}`}
              <ArrowRight size={16} aria-hidden />
            </Link>
          </li>
          <li>
            <Link href={`/careers/intakes?branch=${branch.slug}`} className={nextLinkClass}>
              {`${branch.name} intakes`}
              <ArrowRight size={16} aria-hidden />
            </Link>
          </li>
        </ul>
      </div>
    </section>
  );
}
