import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ApplicantApplications } from "@/components/applicants/ApplicantApplications";
import { messages } from "@/lib/messages/en";
import { getBranchApplicant } from "@/lib/queries/branch-applicants";
import { RecruiterPage } from "./RecruiterPage";
import { SubmittedApplicantDetails } from "./SubmittedApplicantDetails";

const text = messages.recruiter.branchApplicants;

// One person: their details as submitted with their latest application here, then every application to this branch
export async function BranchApplicantContent({
  params,
}: {
  params: Promise<{ applicantId: string }>;
}) {
  await connection();
  const { applicantId } = await params;
  const applicant = await getBranchApplicant(applicantId);
  if (!applicant) notFound();

  return (
    <RecruiterPage
      title={applicant.name}
      breadcrumbs={[
        { label: text.title, href: "/recruiter/applicants" },
        { label: applicant.name },
      ]}
    >
      <SubmittedApplicantDetails
        details={applicant.details}
        headingLevel={2}
        intro={text.detailsIntro}
      />
      <ApplicantApplications applications={applicant.applications} allBranches={false} />
    </RecruiterPage>
  );
}
