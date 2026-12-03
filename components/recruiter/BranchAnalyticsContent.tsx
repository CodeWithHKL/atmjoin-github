import Link from "next/link";
import { connection } from "next/server";
import { BarsChart } from "@/components/analytics/BarsChart";
import { ChartCard } from "@/components/analytics/ChartCard";
import { DailyChart } from "@/components/analytics/DailyChart";
import { StatTile, StatTiles } from "@/components/analytics/StatTile";
import { PageNav } from "@/components/portal/PageNav";
import { messages } from "@/lib/messages/en";
import { getBranchAnalytics } from "@/lib/queries/analytics";
import { currentMalaysiaYear, yearParam } from "@/lib/year-selection";
import { AnalyticsYearSelect } from "./AnalyticsYearSelect";
import { IntakeStatusBadge } from "./IntakeStatusBadge";
import { RecruiterPage } from "./RecruiterPage";

const text = messages.recruiter.analytics;

type Params = { [key: string]: string | string[] | undefined };

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

// Long titles would squeeze the chart, so the bar label is cut; the full title is in the table below
const short = (title: string) => (title.length > 26 ? `${title.slice(0, 25)}…` : title);

export async function BranchAnalyticsContent({ searchParams }: { searchParams: Promise<Params> }) {
  await connection();
  const params = await searchParams;
  return (
    <RecruiterPage
      title={text.title}
      intro={text.branchIntro}
      breadcrumbs={[{ label: messages.recruiter.intakes.title, href: "/recruiter/intakes" }, { label: text.title }]}
    >
      <BranchAnalytics page={first(params.page)} year={first(params.year)} />
    </RecruiterPage>
  );
}

async function BranchAnalytics({ page, year }: { page: string | undefined; year: string | undefined }) {
  const analytics = await getBranchAnalytics({ page, year });
  // The plain URL means this year, so the year is only kept in links when another one is shown
  const yearValue = yearParam(analytics.year, currentMalaysiaYear());
  const pageHref = (next: number) => {
    const search = new URLSearchParams();
    if (yearValue) search.set("year", yearValue);
    if (next > 1) search.set("page", String(next));
    const query = search.toString();
    return query ? `/recruiter/analytics?${query}` : "/recruiter/analytics";
  };
  const { applications, intakes } = analytics;
  const rejectionRows = analytics.rejections.map((entry) => ({
    label: entry.point === "FINAL_SELECTION" ? text.rejections.finalSelection : messages.stage[entry.point],
    applicants: entry.count,
  }));
  const intakeRows = intakes.items.map((row) => ({ ...row, label: short(row.title) }));

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <AnalyticsYearSelect years={analytics.years} year={analytics.year} />
        <p className="text-sm text-(--muted)">{text.yearNote}</p>
      </div>
      <StatTiles>
        <StatTile label={text.tiles.applications} value={applications.total} />
        <StatTile label={text.tiles.selected} value={applications.byStatus.SELECTED} />
        <StatTile label={text.tiles.acceptedOffers} value={applications.offers.ACCEPTED} />
        <StatTile label={text.tiles.placesHeld} value={applications.placesHeld} />
        <StatTile label={text.tiles.draft} value={analytics.intakesByStatus.DRAFT} note={text.tiles.intakes} />
        <StatTile label={text.tiles.published} value={analytics.intakesByStatus.PUBLISHED} note={text.tiles.intakes} />
        <StatTile label={text.tiles.completed} value={analytics.intakesByStatus.COMPLETED} note={text.tiles.intakes} />
      </StatTiles>

      {applications.total === 0 ? (
        <p className="text-(--muted)">{text.noData}</p>
      ) : (
        <div className="grid items-start gap-6 xl:grid-cols-2">
          <ChartCard
            title={text.daily.title}
            help={text.daily.help}
            summary={`${text.daily.title}: ${applications.total}`}
            tableHeaders={[text.daily.day, text.daily.added, text.daily.total]}
            tableRows={analytics.daily.map((point) => [point.day, point.count, point.cumulative])}
          >
            <DailyChart points={analytics.daily} />
          </ChartCard>

          <ChartCard
            title={text.rejections.title}
            help={text.rejections.help}
            summary={rejectionRows.map((row) => `${row.label}: ${row.applicants}`).join(". ")}
            tableHeaders={[text.funnel.stage, text.rejections.applicants]}
            tableRows={rejectionRows.map((row) => [row.label, row.applicants])}
          >
            {rejectionRows.every((row) => row.applicants === 0) ? (
              <p className="text-(--muted)">{text.rejections.none}</p>
            ) : (
              <BarsChart
                rows={rejectionRows}
                series={[{ key: "applicants", name: text.rejections.applicants, colour: "var(--viz-series)" }]}
              />
            )}
          </ChartCard>

          <ChartCard
            title={text.branch.perIntakeTitle}
            help={text.branch.intakesHelp}
            summary={intakeRows.map((row) => `${row.title}: ${row.applications}`).join(". ")}
            tableHeaders={[text.branch.colIntake, text.branch.colApplications]}
            tableRows={intakeRows.map((row) => [row.title, row.applications])}
          >
            <BarsChart
              labelWidth={180}
              rows={intakeRows.map((row) => ({ label: row.label, applications: row.applications }))}
              series={[{ key: "applications", name: text.branch.colApplications, colour: "var(--viz-series)" }]}
            />
          </ChartCard>

          <ChartCard
            title={text.branch.quotaTitle}
            help={text.branch.intakesHelp}
            summary={intakeRows.map((row) => `${row.title}: ${row.placesHeld} of ${row.quota}`).join(". ")}
            tableHeaders={[text.branch.colIntake, text.branch.colQuota, text.branch.held]}
            tableRows={intakeRows.map((row) => [row.title, row.quota, row.placesHeld])}
          >
            <BarsChart
              labelWidth={180}
              rows={intakeRows.map((row) => ({ label: row.label, quota: row.quota, held: row.placesHeld }))}
              series={[
                { key: "quota", name: text.branch.quota, colour: "var(--viz-neutral)" },
                { key: "held", name: text.branch.held, colour: "var(--viz-series)" },
              ]}
            />
          </ChartCard>
        </div>
      )}

      <section>
        <h2 className="font-(family-name:--font-rajdhani) text-2xl font-bold uppercase tracking-tight">
          {text.branch.intakesTitle}
        </h2>
        {intakes.items.length === 0 ? (
          <p className="mt-3 text-(--muted)">{text.branch.empty}</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full min-w-160 text-left text-sm">
              <thead>
                <tr className="border-b border-(--line)">
                  <th scope="col" className="py-2 pr-4 font-semibold">{text.branch.colIntake}</th>
                  <th scope="col" className="py-2 pr-4 font-semibold">{text.branch.colStatus}</th>
                  <th scope="col" className="py-2 pr-4 font-semibold">{text.branch.colApplications}</th>
                  <th scope="col" className="py-2 pr-4 font-semibold">{text.branch.colSelected}</th>
                  <th scope="col" className="py-2 pr-4 font-semibold">{text.branch.colAccepted}</th>
                  <th scope="col" className="py-2 pr-4 font-semibold">{text.branch.colQuota}</th>
                  <th scope="col" className="py-2 font-semibold"><span className="sr-only">{text.branch.open}</span></th>
                </tr>
              </thead>
              <tbody>
                {intakes.items.map((row) => (
                  <tr key={row.id} className="border-b border-(--line)">
                    <th scope="row" className="py-3 pr-4 font-normal">
                      {row.title}
                      <span className="block text-xs text-(--muted)">{row.code}</span>
                    </th>
                    <td className="py-3 pr-4"><IntakeStatusBadge status={row.status} /></td>
                    <td className="py-3 pr-4 tabular-nums">{row.applications}</td>
                    <td className="py-3 pr-4 tabular-nums">{row.selected}</td>
                    <td className="py-3 pr-4 tabular-nums">{row.acceptedOffers}</td>
                    <td className="py-3 pr-4 tabular-nums">{row.quota}</td>
                    <td className="py-3">
                      <Link href={`/recruiter/intakes/${row.id}/analytics`} className="nd-sub font-semibold">
                        {text.branch.open}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <PageNav
          page={intakes.page}
          pageCount={intakes.pageCount}
          hrefFor={pageHref}
        />
      </section>
    </div>
  );
}
