import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { BranchInfo } from "../branches/data";
import { TRACKS } from "@/components/careers/tracks";
import type { StoryFacts } from "./storyDetails";

const linkClass =
  "inline-flex items-center gap-1.5 underline decoration-(--muted) underline-offset-4 hover:decoration-(--fg)";

// Turns the story into a way in: the track they joined on, its requirements, and the matching intakes
export function StoryNextSteps({
  name,
  facts,
  branch,
}: {
  name: string;
  facts: StoryFacts;
  branch: BranchInfo;
}) {
  const track = TRACKS.find((t) => t.id === facts.track);
  const trackName = track?.name ?? "";
  return (
    <aside aria-labelledby="story-next" className="bg-(--sub) p-6 sm:p-8">
      <h2
        id="story-next"
        className="font-(family-name:--font-rajdhani) text-3xl font-bold uppercase tracking-tight text-(--fg) sm:text-4xl"
      >
        Could this be you?
      </h2>
      <p className="mt-3">
        {`${name} joined the ${branch.name} on the ${trackName} track. ${track?.forWho ?? ""}`}
      </p>
      <ul className="mt-6 flex flex-col gap-3 font-semibold sm:flex-row sm:flex-wrap sm:gap-x-8">
        <li>
          <Link href={`/eligibility/${facts.track}`} className={linkClass}>
            {`${trackName} requirements`}
            <ArrowRight size={16} aria-hidden />
          </Link>
        </li>
        <li>
          <Link href={`/careers/intakes?branch=${branch.slug}&track=${facts.track}`} className={linkClass}>
            {`${branch.name} ${trackName.toLowerCase()} intakes`}
            <ArrowRight size={16} aria-hidden />
          </Link>
        </li>
        <li>
          <Link href={`/branches/${branch.slug}`} className={linkClass}>
            {`About the ${branch.name}`}
            <ArrowRight size={16} aria-hidden />
          </Link>
        </li>
      </ul>
    </aside>
  );
}
