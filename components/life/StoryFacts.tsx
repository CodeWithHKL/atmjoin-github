import type { BranchInfo } from "../branches/data";
import { TRACKS } from "@/components/careers/tracks";
import type { StoryFacts as Facts } from "./storyDetails";

// Who they are at a glance; the track ties the story to the portal's three ways in
export function StoryFacts({ facts, branch }: { facts: Facts; branch: BranchInfo }) {
  const track = TRACKS.find((t) => t.id === facts.track);
  const rows = [
    { label: "Branch", value: branch.name },
    { label: "Track", value: track?.name ?? "" },
    { label: "Years in service", value: String(facts.yearsServed) },
  ];
  return (
    <dl
      className="grid grid-cols-3 gap-px border border-(--line) bg-(--line)"
      style={{ borderTopColor: branch.accent, borderTopWidth: 4 }}
    >
      {rows.map((row) => (
        <div key={row.label} className="min-w-0 bg-(--bg) p-3 sm:p-4">
          <dt className="text-xs font-semibold uppercase tracking-wider text-(--muted)">{row.label}</dt>
          <dd className="mt-1 font-(family-name:--font-rajdhani) text-base font-bold uppercase leading-tight tracking-tight text-(--fg) [overflow-wrap:anywhere] sm:text-xl">
            {row.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
