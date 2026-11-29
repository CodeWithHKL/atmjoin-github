import { Branch, IntakeStatus, Track } from "@/generated/prisma/enums";
import { INTAKE_STAGE_FILTERS } from "@/lib/queries/intakes";

/** The staff intake list's filters as they sit in the URL; empty means "any". */
export interface IntakeFilters {
  /** The super admin's list only. */
  branch: string;
  status: string;
  stage: string;
  track: string;
  q: string;
}

type Params = { [key: string]: string | string[] | undefined };

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

/** Reads the filters from the URL, dropping anything that is not a known value. */
export function readIntakeFilters(params: Params): IntakeFilters {
  return {
    branch: Object.values(Branch).find((value) => value === first(params.branch)) ?? "",
    status: Object.values(IntakeStatus).find((value) => value === first(params.status)) ?? "",
    stage: INTAKE_STAGE_FILTERS.find((value) => value === first(params.stage)) ?? "",
    track: Object.values(Track).find((value) => value === first(params.track)) ?? "",
    q: (first(params.q) ?? "").slice(0, 80),
  };
}

/** The filters the query takes: the ones that are set, plus the page. */
export function intakeQuery(filters: IntakeFilters, page: string | string[] | undefined) {
  return {
    ...Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== "")),
    page: first(page),
  };
}

/** The list's URL for a set of filters and a page; empty filters are left out. */
export function intakesHref(basePath: string, filters: IntakeFilters, page: number): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) if (value) params.set(key, value);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `${basePath}?${query}` : basePath;
}
