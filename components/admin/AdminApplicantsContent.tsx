import { connection } from "next/server";
import { applicantQuery, readApplicantFilters } from "@/components/applicants/applicant-filters";
import { ApplicantFiltersBar } from "@/components/applicants/ApplicantFiltersBar";
import { ApplicantResults } from "@/components/applicants/ApplicantResults";
import { getCurrentUser } from "@/lib/auth/authz";
import { messages } from "@/lib/messages/en";
import { getAllApplicantFilterOptions, listAllApplicants } from "@/lib/queries/branch-applicants";
import { AdminPage } from "./AdminPage";

const text = messages.admin.applicants;
const BASE = "/admin/applicants";

type Params = { [key: string]: string | string[] | undefined };

// The recruiters' Applicants list across every branch; the queries check the super admin role again
export async function AdminApplicantsContent({ searchParams }: { searchParams: Promise<Params> }) {
  await connection();
  // The frame turns away anyone else (log in, or "not for you"); load nothing for them
  const viewer = await getCurrentUser();
  if (viewer?.role !== "super_admin") return <AdminPage title={text.title}>{null}</AdminPage>;
  const params = await searchParams;
  const filters = readApplicantFilters(params);
  const [result, options] = await Promise.all([
    listAllApplicants(applicantQuery(filters, params.page)),
    getAllApplicantFilterOptions(),
  ]);

  return (
    <AdminPage title={text.title} intro={text.intro}>
      <ApplicantFiltersBar basePath={BASE} filters={filters} options={options} allBranches />
      <ApplicantResults basePath={BASE} filters={filters} result={result} allBranches />
    </AdminPage>
  );
}
