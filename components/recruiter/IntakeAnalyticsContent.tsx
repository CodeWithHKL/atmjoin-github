import { connection } from "next/server";
import { BarsChart } from "@/components/analytics/BarsChart";
import { ChartCard } from "@/components/analytics/ChartCard";
import { DailyChart } from "@/components/analytics/DailyChart";
import { FunnelChart } from "@/components/analytics/FunnelChart";
import { OFFER_COLOUR, OFFER_ORDER, percent } from "@/components/analytics/offer-colours";
import { StatTile, StatTiles } from "@/components/analytics/StatTile";
import { messages } from "@/lib/messages/en";
import { getIntakeAnalytics } from "@/lib/queries/analytics";
import { IntakeWorkspace } from "./IntakeWorkspace";

const text = messages.recruiter.analytics;


export async function IntakeAnalyticsContent({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  return (
    <IntakeWorkspace intakeId={id} active="analytics">
      {async (intake) => {
        const analytics = await getIntakeAnalytics(intake.id);
        if (!analytics) return null;
        const { applications, funnel, rejections, daily } = analytics;
        const offerRows = OFFER_ORDER.map((state) => ({ label: text.offers[state], applicants: applications.offers[state] }));
        const offerTotal = OFFER_ORDER.reduce((sum, state) => sum + applications.offers[state], 0);
        const rejectionRows = rejections.map((entry) => ({
          label: entry.point === "FINAL_SELECTION" ? text.rejections.finalSelection : messages.stage[entry.point],
          applicants: entry.count,
        }));

        return (
          <div className="space-y-8">
            <p className="max-w-2xl text-(--muted)">{text.intakeIntro}</p>
            <StatTiles>
              <StatTile label={text.tiles.applications} value={applications.total} />
              <StatTile label={text.tiles.quota} value={analytics.intake.quota} />
              <StatTile
                label={text.tiles.placesHeld}
                value={applications.placesHeld}
                note={text.tiles.placesHeldHelp(applications.placesHeld, analytics.intake.quota)}
              />
              <StatTile label={text.tiles.selected} value={applications.byStatus.SELECTED} />
              <StatTile label={text.tiles.waitlisted} value={applications.byStatus.WAITLISTED} />
              <StatTile label={text.tiles.rejected} value={applications.byStatus.REJECTED} />
              <StatTile label={text.tiles.withdrawn} value={applications.byStatus.WITHDRAWN} />
            </StatTiles>

            {applications.total === 0 ? (
              <p className="text-(--muted)">{text.noData}</p>
            ) : (
              <div className="grid items-start gap-6 xl:grid-cols-2">
                <ChartCard
                  title={text.funnel.title}
                  help={`${text.funnel.help} ${text.countsNote}`}
                  summary={funnel
                    .map((row) => text.funnel.summary(messages.stage[row.stage], row.reached))
                    .join(". ")}
                  tableHeaders={[
                    text.funnel.stage,
                    text.funnel.reached,
                    text.outcome.PASSED,
                    text.outcome.FAILED,
                    text.outcome.PENDING,
                    text.outcome.FLAGGED,
                    text.funnel.passRate,
                  ]}
                  tableRows={funnel.map((row) => [
                    messages.stage[row.stage],
                    row.reached,
                    row.outcomes.PASSED,
                    row.outcomes.FAILED,
                    row.outcomes.PENDING,
                    row.outcomes.FLAGGED,
                    percent(row.passRate, text.funnel.noPassRate),
                  ])}
                >
                  <FunnelChart
                    rows={funnel.map((row) => ({
                      name: messages.stage[row.stage],
                      PASSED: row.outcomes.PASSED,
                      FAILED: row.outcomes.FAILED,
                      FLAGGED: row.outcomes.FLAGGED,
                      PENDING: row.outcomes.PENDING,
                    }))}
                  />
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
                  title={text.daily.title}
                  help={text.daily.help}
                  summary={`${text.daily.title}: ${applications.total}`}
                  tableHeaders={[text.daily.day, text.daily.added, text.daily.total]}
                  tableRows={daily.map((point) => [point.day, point.count, point.cumulative])}
                >
                  <DailyChart points={daily} />
                </ChartCard>

                <ChartCard
                  title={text.offers.title}
                  help={text.offers.help}
                  summary={offerRows.map((row) => `${row.label}: ${row.applicants}`).join(". ")}
                  tableHeaders={[text.offers.title, text.offers.applicants]}
                  tableRows={offerRows.map((row) => [row.label, row.applicants])}
                >
                  {offerTotal === 0 ? (
                    <p className="text-(--muted)">{text.noData}</p>
                  ) : (
                    <BarsChart
                      rows={offerRows}
                      series={[{ key: "applicants", name: text.offers.applicants, colour: "var(--viz-series)" }]}
                      cellColours={Object.fromEntries(OFFER_ORDER.map((state) => [text.offers[state], OFFER_COLOUR[state]]))}
                    />
                  )}
                </ChartCard>
              </div>
            )}
          </div>
        );
      }}
    </IntakeWorkspace>
  );
}
