import { formatDate } from "@/components/careers/intakes";
import { messages } from "@/lib/messages/en";
import type { SubmittedApplicantDetails as Details } from "@/lib/queries/recruiter-applicant";

const text = messages.recruiter.applicants;

// The application's own copy of the profile: what the intake works from, even if the profile changes later
export function SubmittedApplicantDetails({ details }: { details: Details }) {
  const rows: { label: string; value: string }[] = [
    { label: text.fullName, value: details.fullName },
    { label: text.icNumber, value: details.icNumber },
    { label: text.dateOfBirth, value: formatDate(details.dateOfBirth) },
    { label: text.gender, value: messages.gender[details.gender] },
    { label: text.citizen, value: details.citizenMalaysian ? text.yes : text.no },
    { label: text.education, value: messages.education[details.education] },
    ...(details.cgpa !== null ? [{ label: text.cgpa, value: details.cgpa.toFixed(2) }] : []),
  ];
  return (
    <section aria-labelledby="applicant-details" className="mt-8">
      <h3
        id="applicant-details"
        className="font-(family-name:--font-rajdhani) text-2xl font-bold uppercase tracking-tight"
      >
        {text.detailsTitle}
      </h3>
      <p className="mt-1 text-sm text-(--muted)">{text.detailsIntro}</p>
      <dl className="mt-4 border-t border-(--line)">
        {rows.map((row) => (
          <div key={row.label} className="flex flex-wrap justify-between gap-x-6 gap-y-1 border-b border-(--line) py-3">
            <dt className="text-(--muted)">{row.label}</dt>
            <dd className="font-semibold">{row.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
