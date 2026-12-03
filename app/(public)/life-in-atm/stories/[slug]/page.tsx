import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ApplyStrip } from "@/components/eligibility/ApplyStrip";
import { BRANCHES } from "@/components/branches/data";
import { MoreStories } from "@/components/life/MoreStories";
import { StoryBody } from "@/components/life/StoryBody";
import { StoryHero } from "@/components/life/StoryHero";
import { STORY_DETAILS } from "@/components/life/storyDetails";
import { STORIES } from "@/components/life/stories";

export function generateStaticParams() {
  return STORIES.map((s) => ({ slug: s.slug }));
}

function findStory(slug: string) {
  const story = STORIES.find((s) => s.slug === slug);
  const detail = STORY_DETAILS[slug];
  const branch = BRANCHES.find((b) => b.slug === story?.branch);
  return story && detail && branch ? { story, detail, branch } : undefined;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const found = findStory(slug);
  return {
    title: found
      ? `${found.story.name}, ${found.story.role} | ATM Join`
      : "Story not found | ATM Join",
  };
}

export default async function StoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const found = findStory(slug);
  if (!found) notFound();
  const { story, detail, branch } = found;

  return (
    <>
      <StoryHero story={story} branch={branch} quote={detail.quote} />
      <StoryBody detail={detail} branch={branch} name={story.name} />
      <MoreStories story={story} branchName={branch.name} />
      <ApplyStrip />
    </>
  );
}
