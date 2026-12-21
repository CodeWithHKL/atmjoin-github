import { formatDate } from "@/components/careers/intakes";
import { HeadingWithInfo } from "@/components/portal/HeadingWithInfo";
import { messages } from "@/lib/messages/en";
import type { SubmittedApplicantDetails as Details } from "@/lib/queries/recruiter-applicant";

const text = messages.recruiter.applicants;

// The application's own copy of the profile: what the intake works from, even if the profile changes later
export function SubmittedApplicantDetails({
  details,
  headingLevel = 3,
  info = text.detailsInfo,
}: {
  details: Details;
  info?: string;
  /** 3 inside the intake workspace, 2 on a page of its own. */
  headingLevel?: 2 | 3;
}) {
  const Heading = headingLevel === 2 ? "h2" : "h3";
  const rows: { label: string; value: string }[] = [
    { label: text.fullName, value: details.fullName },
    { label: text.email, value: details.email },
    { label: text.icNumber, value: details.icNumber },
    { label: text.dateOfBirth, value: formatDate(details.dateOfBirth) },
    { label: text.gender, value: messages.gender[details.gender] },
    { label: text.citizen, value: details.citizenMalaysian ? text.yes : text.no },
    { label: text.education, value: messages.education[details.education] },
    ...(details.cgpa !== null ? [{ label: text.cgpa, value: details.cgpa.toFixed(2) }] : []),
  ];
  return (
    <section aria-labelledby="applicant-details" className="mt-8">
      <HeadingWithInfo topic={text.detailsTitle} info={info}>
        <Heading
          id="applicant-details"
          className="font-(family-name:--font-rajdhani) text-2xl font-bold uppercase tracking-tight"
        >
          {text.detailsTitle}
        </Heading>
      </HeadingWithInfo>
      <dl className="mt-4 border-t border-(--line)">
        {rows.map((row) => (
          <div
            key={row.label}
            className="flex flex-wrap justify-between gap-x-6 gap-y-1 border-b border-(--line) py-3"
          >
            <dt className="text-(--muted)">{row.label}</dt>
            <dd className="font-semibold">{row.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
