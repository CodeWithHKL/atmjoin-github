import { connection } from "next/server";
import { BarsChart, type BarsRow } from "@/components/analytics/BarsChart";
import { ChartCard } from "@/components/analytics/ChartCard";
import { DailyChart } from "@/components/analytics/DailyChart";
import { FunnelChart } from "@/components/analytics/FunnelChart";
import { MultiDailyChart } from "@/components/analytics/MultiDailyChart";
import { OFFER_COLOUR, OFFER_ORDER, percent } from "@/components/analytics/offer-colours";
import { StatTile, StatTiles } from "@/components/analytics/StatTile";
import type { ApplicationStatus, Branch } from "@/generated/prisma/enums";
import { messages } from "@/lib/messages/en";
import { getCrossBranchMetrics } from "@/lib/queries/admin";
import { getAdminAnalytics, type BranchSlice } from "@/lib/queries/admin-analytics";
import { AdminPage } from "./AdminPage";
import { BRANCH_COLOUR, BranchFilter } from "./BranchFilter";

const text = messages.admin.metrics;
const analytics = messages.recruiter.analytics;

type Params = { [key: string]: string | string[] | undefined };

const STATUS_ORDER: ApplicationStatus[] = ["IN_PROGRESS", "SELECTED", "WAITLISTED", "REJECTED", "WITHDRAWN"];

function Counts({ title, rows }: { title: string; rows: [string, number][] }) {
  return (
    <div>
      <h4 className="font-(family-name:--font-rajdhani) text-lg font-bold uppercase tracking-wide">{title}</h4>
      <dl className="mt-2">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 border-b border-(--line) py-2">
            <dt className="text-(--muted)">{label}</dt>
            <dd className="font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export async function MetricsContent({ searchParams }: { searchParams: Promise<Params> }) {
  await connection();
  const params = await searchParams;
  return (
    <AdminPage active="metrics" title={text.title} intro={text.intro}>
      <MetricsView branches={params.branches} />
    </AdminPage>
  );
}

const sum = (slices: BranchSlice[], pick: (slice: BranchSlice) => number) =>
  slices.reduce((total, slice) => total + pick(slice), 0);

async function MetricsView({ branches }: { branches: string | string[] | undefined }) {
  const data = await getAdminAnalytics(branches);
  const numbers = await getCrossBranchMetrics();
  const { slices, selected } = data;
  const names = selected.map((branch) => messages.admin.branch[branch]);

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <BranchFilter selected={selected} />
        <p className="text-sm text-(--muted)">
          {selected.length === 1 ? text.showing(names[0]) : text.comparing(names.join(", "))}. {text.filterHint}
        </p>
      </div>

      <StatTiles>
        <StatTile label={text.tiles.applications} value={sum(slices, (slice) => slice.applications.total)} />
        <StatTile label={text.tiles.selected} value={sum(slices, (slice) => slice.applications.byStatus.SELECTED)} />
        <StatTile label={text.tiles.acceptedOffers} value={sum(slices, (slice) => slice.applications.offers.ACCEPTED)} />
        <StatTile label={text.tiles.placesHeld} value={sum(slices, (slice) => slice.applications.placesHeld)} />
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

function BranchNumbers({ branch, data }: { branch: Branch; data: Awaited<ReturnType<typeof getCrossBranchMetrics>>[Branch] }) {
  return (
    <section className="border border-(--line) p-6">
      <h3 className="font-(family-name:--font-rajdhani) text-2xl font-bold uppercase tracking-tight">
        {messages.admin.branch[branch]}
      </h3>
      <div className="mt-4 space-y-6">
        <Counts
          title={text.intakes}
          rows={Object.entries(data.intakesByStatus).map(([status, count]) => [
            text.intakeStatus[status as keyof typeof text.intakeStatus],
            count,
          ])}
        />
        <Counts
          title={text.applications}
          rows={Object.entries(data.applicationsByStatus).map(([status, count]) => [
            text.applicationStatus[status as keyof typeof text.applicationStatus],
            count,
          ])}
        />
        <Counts
          title={text.inProgress}
          rows={Object.entries(data.inProgressByStage).map(([stage, count]) => [
            messages.stage[stage as keyof typeof messages.stage],
            count,
          ])}
        />
        <Counts
          title={text.offers}
          rows={Object.entries(data.offers).map(([state, count]) => [
            text.offerState[state as keyof typeof text.offerState],
            count,
          ])}
        />
      </div>
    </section>
  );
}

// Two or more branches side by side: one colour per branch, the same in every chart
function ComparisonCharts({ slices, dailyMerged }: { slices: BranchSlice[]; dailyMerged: Awaited<ReturnType<typeof getAdminAnalytics>>["dailyMerged"] }) {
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

// One branch: its own funnel by outcome, rejections, applications over time and offers
function SingleBranchCharts({ slice }: { slice: BranchSlice }) {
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
            series={[{ key: "applicants", name: analytics.rejections.applicants, colour: BRANCH_COLOUR[slice.branch] }]}
          />
        )}
      </ChartCard>

      <ChartCard
        title={analytics.daily.title}
        help={analytics.daily.help}
        summary={`${analytics.daily.title}: ${slice.applications.total}`}
        tableHeaders={[analytics.daily.day, analytics.daily.added, analytics.daily.total]}
        tableRows={slice.daily.map((point) => [point.day, point.count, point.cumulative])}
      >
        <DailyChart points={slice.daily} />
      </ChartCard>

      <ChartCard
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
