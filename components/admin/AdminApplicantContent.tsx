import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ApplicantApplications } from "@/components/applicants/ApplicantApplications";
import { SubmittedApplicantDetails } from "@/components/recruiter/SubmittedApplicantDetails";
import { messages } from "@/lib/messages/en";
import { getApplicantForAdmin } from "@/lib/queries/branch-applicants";
import { AdminPage } from "./AdminPage";

const text = messages.admin.applicants;

// One person across every branch: details as submitted with their latest application, then each application
// with its Medical result
export async function AdminApplicantContent({
  params,
}: {
  params: Promise<{ applicantId: string }>;
}) {
  await connection();
  const { applicantId } = await params;
  const applicant = await getApplicantForAdmin(applicantId);
  if (!applicant) notFound();

  return (
    <AdminPage
      title={applicant.name}
      breadcrumbs={[{ label: text.title, href: "/admin/applicants" }, { label: applicant.name }]}
    >
      <SubmittedApplicantDetails
        details={applicant.details}
        headingLevel={2}
        intro={text.detailsIntro}
      />
      <ApplicantApplications applications={applicant.applications} allBranches />
    </AdminPage>
  );
}
