import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { formatDateTime } from "@/components/careers/intakes";
import { formatWhen } from "@/components/notifications/describe";
import { IntakeStatusBadge } from "@/components/recruiter/IntakeStatusBadge";
import { getCurrentUser } from "@/lib/auth/authz";
import { messages } from "@/lib/messages/en";
import { getIntakeForAdmin } from "@/lib/queries/admin-intake";
import { getIntakeStageOverviewForAdmin } from "@/lib/queries/stages";
import { AdminIntakeApplications } from "./AdminIntakeApplications";
import { AdminIntakeCriteria } from "./AdminIntakeCriteria";
import { AdminIntakeStages } from "./AdminIntakeStages";
import { AdminPage } from "./AdminPage";
import { FactList } from "./FactList";

const text = messages.admin.intakes;
const sectionTitle =
  "font-(family-name:--font-rajdhani) text-2xl font-bold uppercase tracking-tight";

// One intake of any branch, read-only: its facts, criteria, requirements, stages and application counts
export async function AdminIntakeContent({ params }: { params: Promise<{ intakeId: string }> }) {
  await connection();
  // The frame turns away anyone else (log in, or "not for you"); load nothing for them
  const viewer = await getCurrentUser();
  if (viewer?.role !== "super_admin") return <AdminPage title={text.title}>{null}</AdminPage>;
  const { intakeId } = await params;
  const [intake, stages] = await Promise.all([
    getIntakeForAdmin(intakeId),
    getIntakeStageOverviewForAdmin(intakeId),
  ]);
  if (!intake || !stages) notFound();
  const { detail } = intake;

  return (
    <AdminPage
      title={detail.title}
      intro={text.readOnly}
      breadcrumbs={[{ label: text.title, href: "/admin/intakes" }, { label: detail.title }]}
    >
      <div className="grid gap-12 lg:grid-cols-2">
        <section aria-labelledby="intake-overview">
          <h2 id="intake-overview" className={sectionTitle}>
            {text.overviewTitle}
          </h2>
          <FactList
            rows={[
              { label: text.status, value: <IntakeStatusBadge status={intake.status} /> },
              { label: text.branch, value: messages.admin.branch[detail.branch] },
              { label: text.track, value: messages.recruiter.track[detail.track] },
              { label: text.code, value: detail.code },
              { label: text.opens, value: formatDateTime(detail.opensAt) },
              { label: text.closes, value: formatDateTime(detail.closesAt) },
              { label: text.location, value: detail.location },
              { label: text.places, value: String(detail.quota) },
              {
                label: text.createdBy,
                value: (
                  <Link href={`/admin/recruiters/${intake.createdBy.id}`} className="nd-sub">
                    {intake.createdBy.fullName ?? intake.createdBy.email}
                  </Link>
                ),
              },
              { label: text.createdAt, value: formatWhen(intake.createdAt) },
            ]}
          />
        </section>

        <section aria-labelledby="intake-applications">
          <h2 id="intake-applications" className={sectionTitle}>
            {text.applicationsTitle}
          </h2>
          <p className="mt-1 text-sm text-(--muted)">{text.applicationsIntro}</p>
          <AdminIntakeApplications
            intakeId={detail.id}
            quota={detail.quota}
            summary={intake.applications}
          />
        </section>

        <section aria-labelledby="intake-stages">
          <h2 id="intake-stages" className={sectionTitle}>
            {text.stagesTitle}
          </h2>
          <p className="mt-1 text-sm text-(--muted)">{text.stagesIntro}</p>
          <AdminIntakeStages stages={stages} />
        </section>

        <section aria-labelledby="intake-criteria">
          <h2 id="intake-criteria" className={sectionTitle}>
            {text.criteriaTitle}
          </h2>
          <AdminIntakeCriteria detail={detail} />
          <h3 className="mt-8 font-bold">{text.requirementsTitle}</h3>
          {detail.requirements.length === 0 ? (
            <p className="mt-2 text-(--muted)">{text.requirementsNone}</p>
          ) : (
            <FactList
              rows={detail.requirements.map((rule) => ({
                label: messages.requirements.item[rule.item],
                value: rule.required ? text.required : text.optional,
              }))}
            />
          )}
        </section>
      </div>
    </AdminPage>
  );
}
