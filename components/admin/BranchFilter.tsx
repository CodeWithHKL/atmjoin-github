import Link from "next/link";
import type { Branch } from "@/generated/prisma/enums";
import { ALL_BRANCHES, branchSelectionParam, pickBranch } from "@/lib/branch-selection";
import { messages } from "@/lib/messages/en";

const text = messages.admin.metrics;

export const BRANCH_COLOUR: Record<Branch, string> = {
  ARMY: "var(--viz-army)",
  NAVY: "var(--viz-navy)",
  AIR_FORCE: "var(--viz-air)",
};

// The year and track choices ride along, so changing the branches never resets them
const hrefFor = (selected: readonly Branch[], year: string, track: string) => {
  const search = new URLSearchParams();
  const branches = branchSelectionParam(selected);
  if (branches) search.set("branches", branches);
  if (year) search.set("year", year);
  if (track) search.set("track", track);
  const query = search.toString().replaceAll("%2C", ",");
  return query ? `/admin/metrics?${query}` : "/admin/metrics";
};

// Links, so the view works without client JS and every selection has its own URL. From "all" a branch focuses the view; then they toggle in and out;
// the swatch is the colour that branch keeps in every chart, so a filter never repaints the others.
export function BranchFilter({
  selected,
  year,
  track,
}: {
  selected: readonly Branch[];
  year: string;
  track: string;
}) {
  const all = selected.length === ALL_BRANCHES.length;
  const chip = "inline-flex items-center gap-2 border px-3.5 py-1.5 text-sm font-semibold transition-colors";
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
      <p className="w-20 shrink-0 font-(family-name:--font-rajdhani) text-sm font-bold uppercase tracking-widest text-(--muted)">
        {text.filterLabel}
      </p>
      <ul className="flex flex-wrap gap-2">
        <li>
          <Link
            href={hrefFor(ALL_BRANCHES, year, track)}
            aria-current={all ? "true" : undefined}
            className={`${chip} ${all ? "border-(--fg) bg-(--fg) text-(--bg)" : "border-(--line) hover:border-(--fg)"}`}
          >
            {text.allBranches}
          </Link>
        </li>
        {ALL_BRANCHES.map((branch) => {
          const active = selected.includes(branch);
          return (
            <li key={branch}>
              <Link
                href={hrefFor(pickBranch(selected, branch), year, track)}
                aria-current={active && !all ? "true" : undefined}
                className={`${chip} ${active && !all ? "border-(--fg)" : "border-(--line) hover:border-(--fg)"}`}
              >
                <span
                  aria-hidden="true"
                  className="size-3 border border-(--bg) outline outline-1 outline-(--line)"
                  style={{ backgroundColor: BRANCH_COLOUR[branch] }}
                />
                {messages.admin.branch[branch]}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
