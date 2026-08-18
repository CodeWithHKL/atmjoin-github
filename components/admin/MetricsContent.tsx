import { connection } from "next/server";
import { Branch } from "@/generated/prisma/enums";
import { messages } from "@/lib/messages/en";
import { getCrossBranchMetrics } from "@/lib/queries/admin";
import { AdminPage } from "./AdminPage";

const text = messages.admin.metrics;

function Counts({ title, rows }: { title: string; rows: [string, number][] }) {
  return (
    <div>
      <h3 className="font-(family-name:--font-rajdhani) text-lg font-bold uppercase tracking-wide">
        {title}
      </h3>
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

export async function MetricsContent() {
  await connection();
  return (
    <AdminPage active="metrics" title={text.title} intro={text.intro}>
      <MetricsGrid />
    </AdminPage>
  );
}

async function MetricsGrid() {
  const metrics = await getCrossBranchMetrics();
  return (
    <>
      <div className="grid gap-6 lg:grid-cols-3">
        {Object.values(Branch).map((branch) => {
          const data = metrics[branch];
          return (
            <section key={branch} className="border border-(--line) p-6">
              <h2 className="font-(family-name:--font-rajdhani) text-2xl font-bold uppercase tracking-tight">
                {messages.admin.branch[branch]}
              </h2>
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
        })}
      </div>
      <p className="mt-6 text-sm text-(--muted)">{text.declinedNote}</p>
    </>
  );
}
