import { messages } from "@/lib/messages/en";
import type { ApplicationLookup } from "@/lib/queries/admin";

const text = messages.admin.lookup;

function DetailList({ rows }: { rows: { label: string; value: string }[] }) {
  return (
    <dl className="mt-3 border-t border-(--line)">
      {rows.map((row) => (
        <div
          key={row.label}
          className="flex flex-wrap justify-between gap-x-6 gap-y-1 border-b border-(--line) py-2"
        >
          <dt className="text-(--muted)">{row.label}</dt>
          <dd className="font-semibold">{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}

const sectionTitle =
  "font-(family-name:--font-rajdhani) text-2xl font-bold uppercase tracking-tight";

// One application: where it stands, who applied (as submitted) and the Medical result
export function LookupDetails({ application }: { application: ApplicationLookup }) {
  const { medical } = application;
  const optional = (value: number | null) => (value === null ? text.none : String(value));
  return (
    <div className="mt-10 grid max-w-4xl gap-10 lg:grid-cols-2">
      <section aria-labelledby="lookup-application">
        <h2 id="lookup-application" className={sectionTitle}>
          {text.applicationTitle} {application.code}
        </h2>
        <DetailList
          rows={[
            { label: text.intake, value: application.intakeTitle },
            { label: text.branch, value: messages.admin.branch[application.branch] },
            {
              label: text.status,
              value: messages.admin.metrics.applicationStatus[application.status],
            },
            { label: text.stage, value: messages.stage[application.currentStage] },
          ]}
        />
      </section>

      <section aria-labelledby="lookup-applicant">
        <h2 id="lookup-applicant" className={sectionTitle}>
          {text.applicant}
        </h2>
        <p className="mt-1 text-sm text-(--muted)">{text.applicantNote}</p>
        <DetailList
          rows={[
            { label: text.fullName, value: application.applicantName },
            { label: text.icNumber, value: application.icNumber },
          ]}
        />
      </section>

      <section aria-labelledby="lookup-medical" className="lg:col-span-2">
        <h2 id="lookup-medical" className={sectionTitle}>
          {text.medicalTitle}
        </h2>
        {medical ? (
          <DetailList
            rows={[
              { label: text.outcome, value: messages.recruiter.stages.outcome[medical.outcome] },
              { label: text.height, value: optional(medical.heightCm) },
              { label: text.weight, value: optional(medical.weightKg) },
              {
                label: text.fit,
                value:
                  medical.fitForService === null
                    ? text.none
                    : medical.fitForService
                      ? text.yes
                      : text.no,
              },
              { label: text.note, value: medical.doctorNote ?? text.none },
            ]}
          />
        ) : (
          <p className="mt-3 text-(--muted)">{text.noMedical}</p>
        )}
      </section>
    </div>
  );
}
