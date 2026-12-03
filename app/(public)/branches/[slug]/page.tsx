import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BranchCards } from "@/components/site/BranchCards";
import { FindYourFit } from "@/components/site/FindYourFit";
import { IntakeCards } from "@/components/site/IntakeCards";
import { BranchStories } from "@/components/site/PeopleStories";
import { BranchHero } from "@/components/branches/BranchHero";
import { BranchOverview } from "@/components/branches/BranchOverview";
import { BranchTracks } from "@/components/branches/BranchTracks";
import { Pathway } from "@/components/branches/Pathway";
import { RoleAreas } from "@/components/branches/RoleAreas";
import { BRANCHES } from "@/components/branches/data";

export function generateStaticParams() {
  return BRANCHES.map((b) => ({ slug: b.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const branch = BRANCHES.find((b) => b.slug === slug);
  return { title: branch ? `${branch.name} | ATM Join` : "Branch not found | ATM Join" };
}

export default async function BranchPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const branch = BRANCHES.find((b) => b.slug === slug);
  if (!branch) notFound();

  return (
    <>
      <BranchHero branch={branch} />
      <BranchOverview branch={branch} />
      <RoleAreas branch={branch} />
      <BranchTracks branch={branch} />
      <Pathway branch={branch} />
      <BranchStories branch={branch.slug} branchName={branch.name} />
      <IntakeCards branch={branch.slug} />
      <BranchCards exclude={branch.slug} divided />
      <FindYourFit />
    </>
  );
}
