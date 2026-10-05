import { StatTile, StatTiles } from "@/components/analytics/StatTile";
import { messages } from "@/lib/messages/en";
import { branchSelectionParam } from "@/lib/branch-selection";
import { getCrossBranchMetrics } from "@/lib/queries/admin";
import { getAdminAnalytics, type BranchSlice } from "@/lib/queries/admin-analytics";
import { currentMalaysiaYear, yearParam, yearRange } from "@/lib/year-selection";
import { BRANCH_COLOUR, BranchFilter } from "./BranchFilter";
import { BranchNumbers } from "./BranchNumbers";
import { ComparisonCharts } from "./ComparisonCharts";
import { SingleBranchCharts } from "./SingleBranchCharts";
import { YearSelect } from "./YearSelect";

const text = messages.admin.metrics;
const analytics = messages.recruiter.analytics;

const sum = (slices: BranchSlice[], pick: (slice: BranchSlice) => number) =>
  slices.reduce((total, slice) => total + pick(slice), 0);

export async function MetricsView({
  branches,
  year,
}: {
  branches: string | string[] | undefined;
  year: string | string[] | undefined;
}) {
  const data = await getAdminAnalytics({ branches, year });
  const numbers = await getCrossBranchMetrics(yearRange(data.year));
  const { slices, selected } = data;
  const yearText = text.yearText(data.year);
  const names = selected.map((branch) => messages.admin.branch[branch]);
  // One branch on show: its colour edges the tiles and the charts
  const accent = slices.length === 1 ? BRANCH_COLOUR[slices[0].branch] : undefined;

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <BranchFilter selected={selected} year={yearParam(data.year, currentMalaysiaYear())} />
        <YearSelect years={data.years} selected={data.year} branches={branchSelectionParam(selected)} />
        <p className="text-sm text-(--muted)">
          {selected.length === 1 ? text.showing(names[0], yearText) : text.comparing(names.join(", "), yearText)}.{" "}
          {text.filterHint} {text.yearFilterHint}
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
        <p className="text-(--muted)">
          {data.year === "all" ? analytics.noData : text.noDataForYear(data.year)}
        </p>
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
