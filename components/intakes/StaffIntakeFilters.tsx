import { FilterChips } from "@/components/portal/FilterChips";
import { INTAKE_STATUS_COLOUR } from "@/components/recruiter/IntakeStatusBadge";
import { Branch, IntakeStatus, Stage, Track } from "@/generated/prisma/enums";
import { messages } from "@/lib/messages/en";
import { intakesHref, type IntakeFilters } from "./intake-filters";

const text = messages.recruiter;
const list = text.intakes;

const BRANCH_OPTIONS = [
  { id: "", label: list.all },
  ...Object.values(Branch).map((branch) => ({ id: branch, label: messages.admin.branch[branch] })),
];
const STATUS_OPTIONS = [
  { id: "", label: list.all },
  ...Object.values(IntakeStatus).map((status) => ({
    id: status,
    label: text.status[status],
    colour: INTAKE_STATUS_COLOUR[status],
  })),
];
const TRACK_OPTIONS = [
  { id: "", label: list.all },
  ...Object.values(Track).map((track) => ({ id: track, label: text.track[track] })),
];
const STAGE_OPTIONS = [
  { id: "", label: list.all },
  ...Object.values(Stage).map((stage) => ({ id: stage, label: messages.stage[stage] })),
  { id: "FINISHED", label: list.stageFinished },
];

// Branch (super admin only), status, stage and track as chips, and a title or code search
export function StaffIntakeFilters({
  basePath,
  filters,
  allBranches,
}: {
  basePath: string;
  filters: IntakeFilters;
  allBranches: boolean;
}) {
  return (
    <div className="space-y-4">
      {allBranches && (
        <FilterChips
          label={list.branchLabel}
          options={BRANCH_OPTIONS}
          activeId={filters.branch}
          hrefFor={(id) => intakesHref(basePath, { ...filters, branch: id }, 1)}
        />
      )}
      <FilterChips
        label={list.statusLabel}
        options={STATUS_OPTIONS}
        activeId={filters.status}
        hrefFor={(id) => intakesHref(basePath, { ...filters, status: id }, 1)}
      />
      <FilterChips
        label={list.stageLabel}
        options={STAGE_OPTIONS}
        activeId={filters.stage}
        hrefFor={(id) => intakesHref(basePath, { ...filters, stage: id }, 1)}
      />
      <FilterChips
        label={list.trackLabel}
        options={TRACK_OPTIONS}
        activeId={filters.track}
        hrefFor={(id) => intakesHref(basePath, { ...filters, track: id }, 1)}
      />
      <form action={basePath} className="flex flex-wrap gap-3">
        {filters.branch && <input type="hidden" name="branch" value={filters.branch} />}
        {filters.status && <input type="hidden" name="status" value={filters.status} />}
        {filters.stage && <input type="hidden" name="stage" value={filters.stage} />}
        {filters.track && <input type="hidden" name="track" value={filters.track} />}
        <label htmlFor="q" className="sr-only">
          {list.search}
        </label>
        <input
          id="q"
          name="q"
          defaultValue={filters.q}
          placeholder={list.search}
          maxLength={80}
          className="w-full max-w-sm border border-(--line) bg-(--bg) px-3 py-2"
        />
        <button type="submit" className="nd-btn-wipe font-(family-name:--font-rajdhani)">
          <span>{list.searchButton}</span>
        </button>
      </form>
    </div>
  );
}
