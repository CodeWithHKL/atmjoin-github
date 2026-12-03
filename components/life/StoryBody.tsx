import { Info } from "lucide-react";
import type { BranchInfo } from "../branches/data";
import { STORY_SAMPLE_NOTICE } from "./storyDetails";
import type { StoryDetail } from "./storyDetails";
import { StoryDayTimeline } from "./StoryDayTimeline";
import { StoryFacts } from "./StoryFacts";
import { StoryMoments } from "./StoryMoments";
import { StoryNextSteps } from "./StoryNextSteps";
import { StoryParagraphs as Paragraphs } from "./StoryParagraphs";
import { StoryPart as Part } from "./StoryPart";
import { StoryPhoto } from "./StoryPhoto";

// One reading column. The sample notice comes first, so nobody takes the story for a real person's; the facts
// follow, then the story in the order it happened, and it ends on the way in.
export function StoryBody({
  detail,
  branch,
  name,
}: {
  detail: StoryDetail;
  branch: BranchInfo;
  name: string;
}) {
  return (
    <section className="px-6 py-12 sm:px-8 lg:px-12 lg:py-16">
      <div className="mx-auto max-w-3xl">
        <p className="flex items-start gap-3 border border-(--line) p-4 text-sm text-(--muted)">
          <Info size={18} className="mt-0.5 shrink-0" aria-hidden />
          <span>{STORY_SAMPLE_NOTICE}</span>
        </p>

        <div className="mt-8">
          <StoryFacts facts={detail.facts} branch={branch} />
        </div>

        <div className="mt-12 space-y-12 text-(--fg)/90 sm:text-lg">
          <Part title="Why I joined">
            <Paragraphs paragraphs={detail.whyIJoined} />
          </Part>

          <Part title="Getting in">
            <Paragraphs paragraphs={detail.gettingIn} />
          </Part>

          <Part title="What my work looks like">
            <Paragraphs paragraphs={detail.myWork} />
          </Part>

          <StoryPhoto image={detail.workImage} name={name} />

          <Part title="A day in my life">
            <StoryDayTimeline day={detail.day} />
          </Part>

          <Part title="Highs and lows">
            <StoryMoments hardest={detail.hardestMoment} best={detail.bestMoment} />
          </Part>

          <Part title="Life outside work">
            <Paragraphs paragraphs={detail.outsideWork} />
          </Part>

          <Part title="What's next for me">
            <p className="mt-4">{detail.whatsNext}</p>
          </Part>

          <div className="border-l-4 border-(--accent) pl-5">
            <Part title="My advice to you">
              <p className="mt-4">{detail.advice}</p>
            </Part>
          </div>

          <StoryNextSteps name={name} facts={detail.facts} branch={branch} />
        </div>
      </div>
    </section>
  );
}
