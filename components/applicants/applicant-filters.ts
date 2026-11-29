import { ApplicationStatus, Branch, Track } from "@/generated/prisma/enums";

/** The applicants list's filters as they sit in the URL; empty means "any". */
export interface ApplicantFilters {
  status: string;
  track: string;
  intakeId: string;
  year: string;
  q: string;
  /** The super admin's list only. */
  branch: string;
}

type Params = { [key: string]: string | string[] | undefined };

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

/** Reads the filters from the URL, dropping anything that is not a known value. */
export function readApplicantFilters(params: Params): ApplicantFilters {
  const year = first(params.year) ?? "";
  return {
    status: Object.values(ApplicationStatus).find((value) => value === first(params.status)) ?? "",
    track: Object.values(Track).find((value) => value === first(params.track)) ?? "",
    intakeId: (first(params.intakeId) ?? "").slice(0, 64),
    year: /^\d{4}$/.test(year) ? year : "",
    q: (first(params.q) ?? "").slice(0, 80),
    branch: Object.values(Branch).find((value) => value === first(params.branch)) ?? "",
  };
}

/** The filters the query takes: the ones that are set, plus the page. */
export function applicantQuery(filters: ApplicantFilters, page: string | string[] | undefined) {
  return {
    ...Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== "")),
    page: first(page),
  };
}

/** The list's URL for a set of filters and a page; empty filters are left out so the plain URL means "everyone". */
export function applicantsHref(basePath: string, filters: ApplicantFilters, page: number): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) if (value) params.set(key, value);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `${basePath}?${query}` : basePath;
}
