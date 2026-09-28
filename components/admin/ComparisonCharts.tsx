import { BarsChart, type BarsRow } from "@/components/analytics/BarsChart";
import { ChartCard } from "@/components/analytics/ChartCard";
import { MultiDailyChart } from "@/components/analytics/MultiDailyChart";
import { OFFER_ORDER, percent } from "@/components/analytics/offer-colours";
import type { ApplicationStatus } from "@/generated/prisma/enums";
import { messages } from "@/lib/messages/en";
import type { AdminAnalytics, BranchSlice } from "@/lib/queries/admin-analytics";
import { BRANCH_COLOUR } from "./BranchFilter";

const text = messages.admin.metrics;
const analytics = messages.recruiter.analytics;

const STATUS_ORDER: ApplicationStatus[] = ["IN_PROGRESS", "SELECTED", "WAITLISTED", "REJECTED", "WITHDRAWN"];

// Two or more branches side by side: one colour per branch, the same in every chart
export function ComparisonCharts({ slices, dailyMerged }: { slices: BranchSlice[]; dailyMerged: AdminAnalytics["dailyMerged"] }) {
  const series = slices.map((slice) => ({
    key: slice.branch,
    name: messages.admin.branch[slice.branch],
    colour: BRANCH_COLOUR[slice.branch],
  }));
  const branchHeaders = series.map((entry) => entry.name);

  const statusRows: BarsRow[] = STATUS_ORDER.map((status) => ({
    label: text.applicationStatus[status],
    ...Object.fromEntries(slices.map((slice) => [slice.branch, slice.applications.byStatus[status]])),
  }));
  const stageRows: BarsRow[] = slices[0].funnel.map((row, index) => ({
    label: messages.stage[row.stage],
    ...Object.fromEntries(slices.map((slice) => [slice.branch, slice.funnel[index].reached])),
  }));
  const offerRows: BarsRow[] = OFFER_ORDER.map((state) => ({
    label: analytics.offers[state],
    ...Object.fromEntries(slices.map((slice) => [slice.branch, slice.applications.offers[state]])),
  }));
  const quotaRows: BarsRow[] = slices.map((slice) => ({
    label: messages.admin.branch[slice.branch],
    quota: slice.quota,
    held: slice.applications.placesHeld,
  }));
  const summarize = (rows: BarsRow[]) =>
    rows.map((row) => `${row.label}: ${slices.map((slice) => `${messages.admin.branch[slice.branch]} ${row[slice.branch]}`).join(", ")}`).join(". ");

  return (
    <div className="grid items-start gap-6 xl:grid-cols-2">
      <ChartCard
        title={text.statusTitle}
        help={text.statusHelp}
        summary={summarize(statusRows)}
        tableHeaders={[text.status, ...branchHeaders]}
        tableRows={statusRows.map((row) => [row.label, ...slices.map((slice) => row[slice.branch] as number)])}
      >
        <BarsChart rows={statusRows} series={series} />
      </ChartCard>

      <ChartCard
        title={text.stageTitle}
        help={text.stageHelp}
        summary={summarize(stageRows)}
        tableHeaders={[text.stageColumn, ...branchHeaders.map((name) => `${name} (${analytics.funnel.passRate})`)]}
        tableRows={slices[0].funnel.map((row, index) => [
          messages.stage[row.stage],
          ...slices.map(
            (slice) =>
              `${slice.funnel[index].reached} (${percent(slice.funnel[index].passRate, analytics.funnel.noPassRate)})`,
          ),
        ])}
      >
        <BarsChart rows={stageRows} series={series} />
      </ChartCard>

      <ChartCard
        title={analytics.daily.title}
        help={analytics.daily.help}
        summary={`${analytics.daily.title}: ${slices.map((slice) => `${messages.admin.branch[slice.branch]} ${slice.applications.total}`).join(", ")}`}
        tableHeaders={[analytics.daily.day, ...branchHeaders]}
        tableRows={dailyMerged.map((row) => [row.day, ...slices.map((slice) => row[slice.branch])])}
      >
        <MultiDailyChart rows={dailyMerged} lines={series} />
      </ChartCard>

      <ChartCard
        title={text.offersTitle}
        help={analytics.offers.help}
        summary={summarize(offerRows)}
        tableHeaders={[analytics.offers.title, ...branchHeaders]}
        tableRows={offerRows.map((row) => [row.label, ...slices.map((slice) => row[slice.branch] as number)])}
      >
        <BarsChart rows={offerRows} series={series} />
      </ChartCard>

      <ChartCard
        title={text.quotaTitle}
        help={text.quotaHelp}
        summary={quotaRows.map((row) => `${row.label}: ${row.held} of ${row.quota}`).join(". ")}
        tableHeaders={[text.filterLabel, text.quota, text.held]}
        tableRows={quotaRows.map((row) => [row.label, row.quota as number, row.held as number])}
      >
        <BarsChart
          rows={quotaRows}
          series={[
            { key: "quota", name: text.quota, colour: "var(--viz-neutral)" },
            { key: "held", name: text.held, colour: "var(--viz-series)" },
          ]}
          labelWidth={150}
        />
      </ChartCard>
    </div>
  );
}
