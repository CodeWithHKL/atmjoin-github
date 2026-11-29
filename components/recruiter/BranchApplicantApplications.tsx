import Link from "next/link";
import { ApplicationStatusBadge } from "@/components/applications/ApplicationStatusBadge";
import { formatDate } from "@/components/careers/intakes";
import { messages } from "@/lib/messages/en";
import type { BranchApplicantApplication } from "@/lib/queries/branch-applicants";

const text = messages.recruiter.branchApplicants;

// How an application ended, or where it stands; the status badge carries the rest
function outcomeLine(application: BranchApplicantApplication): string {
  if (application.status === "REJECTED") {
    return application.rejectedAtStage
      ? text.rejectedAt(messages.stage[application.rejectedAtStage])
      : text.rejectedFinal;
  }
  if (application.status === "SELECTED" && application.offer) return text.offer[application.offer];
  return text.stage(messages.stage[application.currentStage]);
}

// Every application this person made to the branch, newest first, each linking to its own applicant page
export function BranchApplicantApplications({
  applications,
}: {
  applications: readonly BranchApplicantApplication[];
}) {
  return (
    <section aria-labelledby="branch-applications" className="mt-10">
      <h2
        id="branch-applications"
        className="font-(family-name:--font-rajdhani) text-2xl font-bold uppercase tracking-tight"
      >
        {text.applicationsTitle}
      </h2>
      <p className="mt-1 text-sm text-(--muted)">{text.applicationsIntro}</p>
      <ul className="mt-4 divide-y divide-(--line) border-y border-(--line)">
        {applications.map((application) => (
          <li
            key={application.applicationId}
            className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-5"
          >
            <div>
              <p className="font-(family-name:--font-rajdhani) text-xl font-bold uppercase tracking-tight">
                {application.intakeTitle}
              </p>
              <p className="mt-1 text-sm text-(--muted)">
                {application.code} · {messages.recruiter.track[application.track]} ·{" "}
                {text.applied(formatDate(application.appliedOn))}
              </p>
              <p className="mt-1 text-sm">{outcomeLine(application)}</p>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <ApplicationStatusBadge status={application.status} />
              <Link
                href={`/recruiter/intakes/${application.intakeId}/applicants/${application.applicationId}`}
                className="nd-sub text-sm font-semibold"
              >
                {text.open}
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
