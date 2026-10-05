import { BarsChart } from "@/components/analytics/BarsChart";
import { ChartCard } from "@/components/analytics/ChartCard";
import { DailyChart } from "@/components/analytics/DailyChart";
import { FunnelChart } from "@/components/analytics/FunnelChart";
import { OFFER_COLOUR, OFFER_ORDER, percent } from "@/components/analytics/offer-colours";
import { messages } from "@/lib/messages/en";
import type { BranchSlice } from "@/lib/queries/admin-analytics";
import { BRANCH_COLOUR } from "./BranchFilter";

const analytics = messages.recruiter.analytics;

// One branch: its own funnel by outcome, rejections, applications over time and offers
export function SingleBranchCharts({ slice }: { slice: BranchSlice }) {
  // The branch colour edges every card and draws the timeline; rejections stay grey so a green branch never reads as "good"
  const accent = BRANCH_COLOUR[slice.branch];
  const rejectionRows = slice.rejections.map((entry) => ({
    label: entry.point === "FINAL_SELECTION" ? analytics.rejections.finalSelection : messages.stage[entry.point],
    applicants: entry.count,
  }));
  const offerRows = OFFER_ORDER.map((state) => ({
    label: analytics.offers[state],
    applicants: slice.applications.offers[state],
  }));
  const offerTotal = offerRows.reduce((total, row) => total + row.applicants, 0);

  return (
    <div className="grid items-start gap-6 xl:grid-cols-2">
      <ChartCard
        accent={accent}
        title={analytics.funnel.title}
        help={`${analytics.funnel.help} ${analytics.countsNote}`}
        summary={slice.funnel.map((row) => analytics.funnel.summary(messages.stage[row.stage], row.reached)).join(". ")}
        tableHeaders={[
          analytics.funnel.stage,
          analytics.funnel.reached,
          analytics.outcome.PASSED,
          analytics.outcome.FAILED,
          analytics.outcome.PENDING,
          analytics.outcome.FLAGGED,
          analytics.funnel.passRate,
        ]}
        tableRows={slice.funnel.map((row) => [
          messages.stage[row.stage],
          row.reached,
          row.outcomes.PASSED,
          row.outcomes.FAILED,
          row.outcomes.PENDING,
          row.outcomes.FLAGGED,
          percent(row.passRate, analytics.funnel.noPassRate),
        ])}
      >
        <FunnelChart
          rows={slice.funnel.map((row) => ({
            name: messages.stage[row.stage],
            PASSED: row.outcomes.PASSED,
            FAILED: row.outcomes.FAILED,
            FLAGGED: row.outcomes.FLAGGED,
            PENDING: row.outcomes.PENDING,
          }))}
        />
      </ChartCard>

      <ChartCard
        accent={accent}
        title={analytics.rejections.title}
        help={analytics.rejections.help}
        summary={rejectionRows.map((row) => `${row.label}: ${row.applicants}`).join(". ")}
        tableHeaders={[analytics.funnel.stage, analytics.rejections.applicants]}
        tableRows={rejectionRows.map((row) => [row.label, row.applicants])}
      >
        {rejectionRows.every((row) => row.applicants === 0) ? (
          <p className="text-(--muted)">{analytics.rejections.none}</p>
        ) : (
          <BarsChart
            rows={rejectionRows}
            series={[{ key: "applicants", name: analytics.rejections.applicants, colour: "var(--viz-neutral)" }]}
          />
        )}
      </ChartCard>

      <ChartCard
        accent={accent}
        title={analytics.daily.title}
        help={analytics.daily.help}
        summary={`${analytics.daily.title}: ${slice.applications.total}`}
        tableHeaders={[analytics.daily.day, analytics.daily.added, analytics.daily.total]}
        tableRows={slice.daily.map((point) => [point.day, point.count, point.cumulative])}
      >
        <DailyChart points={slice.daily} colour={accent} />
      </ChartCard>

      <ChartCard
        accent={accent}
        title={analytics.offers.title}
        help={analytics.offers.help}
        summary={offerRows.map((row) => `${row.label}: ${row.applicants}`).join(". ")}
        tableHeaders={[analytics.offers.title, analytics.offers.applicants]}
        tableRows={offerRows.map((row) => [row.label, row.applicants])}
      >
        {offerTotal === 0 ? (
          <p className="text-(--muted)">{analytics.noData}</p>
        ) : (
          <BarsChart
            rows={offerRows}
            series={[{ key: "applicants", name: analytics.offers.applicants, colour: "var(--viz-series)" }]}
            cellColours={Object.fromEntries(OFFER_ORDER.map((state) => [analytics.offers[state], OFFER_COLOUR[state]]))}
          />
        )}
      </ChartCard>
    </div>
  );
}
