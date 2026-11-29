export interface BranchApplicantFilters {
  status: string;
  track: string;
  intakeId: string;
  year: string;
  q: string;
}

/** The list's URL for a set of filters and a page; empty filters are left out so the plain URL means "everyone". */
export function branchApplicantsHref(filters: BranchApplicantFilters, page: number): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) if (value) params.set(key, value);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `/recruiter/applicants?${query}` : "/recruiter/applicants";
}
