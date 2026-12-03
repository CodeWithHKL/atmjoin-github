import Link from "next/link";
import { ApplicationStatusBadge } from "@/components/applications/ApplicationStatusBadge";
import { formatDate } from "@/components/careers/intakes";
import { messages } from "@/lib/messages/en";
import type { BranchApplicantApplication } from "@/lib/queries/branch-applicants";
import { ApplicantMedicalLine } from "./ApplicantMedicalLine";
import { ApplicantSentDocuments } from "./ApplicantSentDocuments";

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

// Every application in scope, newest first. Recruiters open each one's own page; the super admin, who has no
// per-intake pages, sees the branch and the Medical result in the row instead.
export function ApplicantApplications({
  applications,
  allBranches,
}: {
  applications: readonly BranchApplicantApplication[];
  allBranches: boolean;
}) {
  const admin = messages.admin.applicants;
  return (
    <section aria-labelledby="applicant-applications" className="mt-10">
      <h2
        id="applicant-applications"
        className="font-(family-name:--font-rajdhani) text-2xl font-bold uppercase tracking-tight"
      >
        {allBranches ? admin.applicationsTitle : text.applicationsTitle}
      </h2>
      <p className="mt-1 text-sm text-(--muted)">
        {allBranches ? admin.applicationsIntro : text.applicationsIntro}
      </p>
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
                {allBranches && `${messages.admin.branch[application.branch]} · `}
                {application.code} · {messages.recruiter.track[application.track]} ·{" "}
                {text.applied(formatDate(application.appliedOn))}
              </p>
              <p className="mt-1 text-sm">{outcomeLine(application)}</p>
              {application.medical !== undefined && (
                <ApplicantMedicalLine medical={application.medical} />
              )}
              {application.documents !== undefined && (
                <ApplicantSentDocuments documents={application.documents} />
              )}
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <ApplicationStatusBadge status={application.status} />
              {!allBranches && (
                <Link
                  href={`/recruiter/intakes/${application.intakeId}/applicants/${application.applicationId}`}
                  className="nd-sub text-sm font-semibold"
                >
                  {text.open}
                </Link>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
