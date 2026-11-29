"use client";

import Link from "next/link";
import { use } from "react";
import type { Branch, Track } from "@/generated/prisma/enums";
import { messages } from "@/lib/messages/en";
import type { OpenIntakeCounts } from "@/lib/queries/intakes";
import { branchSlug, trackSlug } from "./slugs";

const text = messages.findYourFit.result;

// The counts are read on the server when the page loads; this waits for them only once the result shows.
export function OpenIntakesLine({
  openCounts,
  branch,
  track,
  branchLabel,
  trackLabel,
}: {
  openCounts: Promise<OpenIntakeCounts | null>;
  branch: Branch;
  track: Track;
  branchLabel: string;
  trackLabel: string;
}) {
  const counts = use(openCounts);
  if (!counts) {
    return (
      <Link href="/careers/intakes" className="font-semibold underline underline-offset-4">
        {text.seeAll}
      </Link>
    );
  }
  const count = counts[`${branch}:${track}`] ?? 0;
  const href =
    count > 0
      ? `/careers/intakes?branch=${branchSlug(branch)}&track=${trackSlug(track)}&status=open`
      : "/careers/intakes";
  return (
    <p>
      <span className="font-semibold">{text.openNow(count, branchLabel, trackLabel)}</span>{" "}
      <Link href={href} className="underline underline-offset-4">
        {count > 0 ? text.seeOpen : text.seeAll}
      </Link>
    </p>
  );
}
