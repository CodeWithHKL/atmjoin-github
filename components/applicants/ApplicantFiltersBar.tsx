import { FilterChips } from "@/components/portal/FilterChips";
import { ApplicationStatus, Branch, Track } from "@/generated/prisma/enums";
import { messages } from "@/lib/messages/en";
import type { ApplicantFilterOptions } from "@/lib/queries/branch-applicants";
import { applicantsHref, type ApplicantFilters } from "./applicant-filters";

const text = messages.recruiter.branchApplicants;

const STATUS_OPTIONS = [
  { id: "", label: text.all },
  ...Object.values(ApplicationStatus).map((status) => ({
    id: status,
    label: messages.recruiter.applicants.status[status],
  })),
];
const TRACK_OPTIONS = [
  { id: "", label: text.all },
  ...Object.values(Track).map((track) => ({ id: track, label: messages.recruiter.track[track] })),
];
const BRANCH_OPTIONS = [
  { id: "", label: text.all },
  ...Object.values(Branch).map((branch) => ({ id: branch, label: messages.admin.branch[branch] })),
];

const control = "mt-1.5 w-full border border-(--line) bg-(--bg) px-3 py-2 text-base";

// Branch (super admin only), status and track as chips; search, intake and year in one plain GET form, so every
// view has a shareable URL
export function ApplicantFiltersBar({
  basePath,
  filters,
  options,
  allBranches,
}: {
  basePath: string;
  filters: ApplicantFilters;
  options: ApplicantFilterOptions;
  /** The super admin's list: adds the branch filter and names each intake's branch. */
  allBranches: boolean;
}) {
  return (
    <div className="space-y-4">
      {allBranches && (
        <FilterChips
          label={text.branchLabel}
          options={BRANCH_OPTIONS}
          activeId={filters.branch}
          hrefFor={(id) => applicantsHref(basePath, { ...filters, branch: id }, 1)}
        />
      )}
      <FilterChips
        label={text.statusLabel}
        options={STATUS_OPTIONS}
        activeId={filters.status}
        hrefFor={(id) => applicantsHref(basePath, { ...filters, status: id }, 1)}
      />
      <FilterChips
        label={text.trackLabel}
        options={TRACK_OPTIONS}
        activeId={filters.track}
        hrefFor={(id) => applicantsHref(basePath, { ...filters, track: id }, 1)}
      />
      <form
        action={basePath}
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[2fr_2fr_1fr_auto] lg:items-start"
      >
        {filters.branch && <input type="hidden" name="branch" value={filters.branch} />}
        {filters.status && <input type="hidden" name="status" value={filters.status} />}
        {filters.track && <input type="hidden" name="track" value={filters.track} />}
        <div>
          <label htmlFor="q" className="block text-sm font-semibold">
            {text.search}
          </label>
          <input
            id="q"
            name="q"
            defaultValue={filters.q}
            maxLength={80}
            autoComplete="off"
            aria-describedby="q-hint"
            className={control}
          />
          <p id="q-hint" className="mt-1 text-sm text-(--muted)">
            {text.searchHint}
          </p>
        </div>
        <div>
          <label htmlFor="intakeId" className="block text-sm font-semibold">
            {text.intake}
          </label>
          <select id="intakeId" name="intakeId" defaultValue={filters.intakeId} className={control}>
            <option value="">{text.allIntakes}</option>
            {options.intakes.map((intake) => (
              <option key={intake.id} value={intake.id}>
                {allBranches ? `${messages.admin.branch[intake.branch]}: ` : ""}
                {intake.title} ({intake.code})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="year" className="block text-sm font-semibold">
            {text.year}
          </label>
          <select id="year" name="year" defaultValue={filters.year} className={control}>
            <option value="">{text.allYears}</option>
            {options.years.map((year) => (
              <option key={year} value={year}>
                {year}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className="nd-btn-wipe font-(family-name:--font-rajdhani) lg:mt-7">
          <span>{text.searchButton}</span>
        </button>
      </form>
    </div>
  );
}
