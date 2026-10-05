import { StatTile, StatTiles } from "@/components/analytics/StatTile";
import { messages } from "@/lib/messages/en";
import { getCrossBranchMetrics } from "@/lib/queries/admin";
import { getAdminAnalytics, type BranchSlice } from "@/lib/queries/admin-analytics";
import { BRANCH_COLOUR, BranchFilter } from "./BranchFilter";
import { BranchNumbers } from "./BranchNumbers";
import { ComparisonCharts } from "./ComparisonCharts";
import { SingleBranchCharts } from "./SingleBranchCharts";

const text = messages.admin.metrics;
const analytics = messages.recruiter.analytics;

const sum = (slices: BranchSlice[], pick: (slice: BranchSlice) => number) =>
  slices.reduce((total, slice) => total + pick(slice), 0);

export async function MetricsView({ branches }: { branches: string | string[] | undefined }) {
  const data = await getAdminAnalytics(branches);
  const numbers = await getCrossBranchMetrics();
  const { slices, selected } = data;
  const names = selected.map((branch) => messages.admin.branch[branch]);
  // One branch on show: its colour edges the tiles and the charts
  const accent = slices.length === 1 ? BRANCH_COLOUR[slices[0].branch] : undefined;

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <BranchFilter selected={selected} />
        <p className="text-sm text-(--muted)">
          {selected.length === 1 ? text.showing(names[0]) : text.comparing(names.join(", "))}. {text.filterHint}
        </p>
      </div>

      <StatTiles>
        <StatTile label={text.tiles.applications} value={sum(slices, (slice) => slice.applications.total)} accent={accent} />
        <StatTile
          label={text.tiles.selected}
          value={sum(slices, (slice) => slice.applications.byStatus.SELECTED)}
          accent={accent}
        />
        <StatTile
          label={text.tiles.acceptedOffers}
          value={sum(slices, (slice) => slice.applications.offers.ACCEPTED)}
          accent={accent}
        />
        <StatTile label={text.tiles.placesHeld} value={sum(slices, (slice) => slice.applications.placesHeld)} accent={accent} />
      </StatTiles>

      {sum(slices, (slice) => slice.applications.total) === 0 ? (
        <p className="text-(--muted)">{analytics.noData}</p>
      ) : slices.length === 1 ? (
        <SingleBranchCharts slice={slices[0]} />
      ) : (
        <ComparisonCharts slices={slices} dailyMerged={data.dailyMerged} />
      )}

      <section>
        <h2 className="font-(family-name:--font-rajdhani) text-2xl font-bold uppercase tracking-tight">
          {text.numbersTitle}
        </h2>
        <div className="mt-4 grid gap-6 lg:grid-cols-3">
          {selected.map((branch) => (
            <BranchNumbers key={branch} branch={branch} data={numbers[branch]} />
          ))}
        </div>
        <p className="mt-6 text-sm text-(--muted)">{text.declinedNote}</p>
      </section>
    </div>
  );
}
