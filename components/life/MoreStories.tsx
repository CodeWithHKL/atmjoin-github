import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { StoryCard } from "./StoryCard";
import { STORIES } from "./stories";
import type { Story } from "./stories";

const LIMIT = 3;

// Others from the same service, so a reader can keep going without going back to the list
export function MoreStories({ story, branchName }: { story: Story; branchName: string }) {
  const others = STORIES.filter((s) => s.branch === story.branch && s.slug !== story.slug).slice(
    0,
    LIMIT,
  );
  if (others.length === 0) return null;
  return (
    <section className="border-t border-(--line) px-6 py-16 sm:px-8 lg:px-12 lg:py-20">
      <div className="mx-auto max-w-7xl">
        <h2 className="font-(family-name:--font-rajdhani) text-4xl font-bold uppercase leading-none tracking-tight sm:text-5xl">
          {`More ${branchName} stories`}
        </h2>
        <ul className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {others.map((s) => (
            <StoryCard key={s.slug} story={s} poster />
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
