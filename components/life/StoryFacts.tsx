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
    { label: "Home state", value: facts.homeState },
    { label: "Joined with", value: facts.joinedWith },
  ];
  return (
    <dl
      className="grid grid-cols-2 gap-px border border-(--line) bg-(--line) sm:grid-cols-3"
      style={{ borderTopColor: branch.accent, borderTopWidth: 4 }}
    >
      {rows.map((row) => (
        <div key={row.label} className="bg-(--bg) p-4 last:col-span-2">
          <dt className="text-xs font-semibold uppercase tracking-wider text-(--muted)">{row.label}</dt>
          <dd className="mt-1 font-(family-name:--font-rajdhani) text-xl font-bold uppercase leading-tight tracking-tight text-(--fg)">
            {row.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
