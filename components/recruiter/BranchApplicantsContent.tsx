import { connection } from "next/server";
import { ApplicationStatus, Track } from "@/generated/prisma/enums";
import { messages } from "@/lib/messages/en";
import { listBranchApplicants } from "@/lib/queries/branch-applicants";
import type { BranchApplicantFilters } from "./branch-applicant-filters";
import { BranchApplicantFiltersBar } from "./BranchApplicantFiltersBar";
import { BranchApplicantResults } from "./BranchApplicantResults";
import { RecruiterPage } from "./RecruiterPage";

const text = messages.recruiter.branchApplicants;

type Params = { [key: string]: string | string[] | undefined };

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

// Everyone who applied to the branch; the query checks the recruiter and branch again
export async function BranchApplicantsContent({ searchParams }: { searchParams: Promise<Params> }) {
  await connection();
  const params = await searchParams;
  const filters: BranchApplicantFilters = {
    status: Object.values(ApplicationStatus).find((value) => value === first(params.status)) ?? "",
    track: Object.values(Track).find((value) => value === first(params.track)) ?? "",
    intakeId: (first(params.intakeId) ?? "").slice(0, 64),
    year: /^\d{4}$/.test(first(params.year) ?? "") ? (first(params.year) ?? "") : "",
    q: (first(params.q) ?? "").slice(0, 80),
  };
  const result = await listBranchApplicants({
    ...Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== "")),
    page: first(params.page),
  });

  return (
    <RecruiterPage title={text.title} intro={text.intro}>
      <BranchApplicantFiltersBar filters={filters} />
      <BranchApplicantResults filters={filters} result={result} />
    </RecruiterPage>
  );
}
