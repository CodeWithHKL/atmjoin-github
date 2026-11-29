import { connection } from "next/server";
import { applicantQuery, readApplicantFilters } from "@/components/applicants/applicant-filters";
import { ApplicantFiltersBar } from "@/components/applicants/ApplicantFiltersBar";
import { ApplicantResults } from "@/components/applicants/ApplicantResults";
import { getCurrentUser } from "@/lib/auth/authz";
import { messages } from "@/lib/messages/en";
import {
  getBranchApplicantFilterOptions,
  listBranchApplicants,
} from "@/lib/queries/branch-applicants";
import { RecruiterPage } from "./RecruiterPage";

const text = messages.recruiter.branchApplicants;
const BASE = "/recruiter/applicants";

type Params = { [key: string]: string | string[] | undefined };

// Everyone who applied to the branch; the queries check the recruiter and branch again
export async function BranchApplicantsContent({ searchParams }: { searchParams: Promise<Params> }) {
  await connection();
  // The frame turns away anyone else (log in, or "not for you"); load nothing for them
  const viewer = await getCurrentUser();
  if (viewer?.role !== "recruiter") return <RecruiterPage title={text.title}>{null}</RecruiterPage>;
  const params = await searchParams;
  // A recruiter has no branch filter: the list is always their own branch
  const filters = { ...readApplicantFilters(params), branch: "" };
  const [result, options] = await Promise.all([
    listBranchApplicants(applicantQuery(filters, params.page)),
    getBranchApplicantFilterOptions(),
  ]);

  return (
    <RecruiterPage title={text.title} intro={text.intro}>
      <ApplicantFiltersBar
        basePath={BASE}
        filters={filters}
        options={options}
        allBranches={false}
      />
      <ApplicantResults basePath={BASE} filters={filters} result={result} allBranches={false} />
    </RecruiterPage>
  );
}
