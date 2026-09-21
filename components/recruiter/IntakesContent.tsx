import Link from "next/link";
import { connection } from "next/server";
import { Plus } from "lucide-react";
import { formatDateTime } from "@/components/careers/intakes";
import { FilterChips } from "@/components/portal/FilterChips";
import { PageNav } from "@/components/portal/PageNav";
import { ResultCount } from "@/components/portal/ResultCount";
import { IntakeStatus, Stage, Track } from "@/generated/prisma/enums";
import { messages } from "@/lib/messages/en";
import { INTAKE_STAGE_FILTERS, listBranchIntakes } from "@/lib/queries/intakes";
import { INTAKE_STATUS_COLOUR, IntakeStatusBadge } from "./IntakeStatusBadge";
import { RecruiterPage } from "./RecruiterPage";

const text = messages.recruiter;
const list = text.intakes;

type Params = { [key: string]: string | string[] | undefined };

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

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

const stageName = (stage: (typeof INTAKE_STAGE_FILTERS)[number]) =>
  stage === "FINISHED" ? list.stageFinished : messages.stage[stage];

interface Filters {
  status: string;
  stage: string;
  track: string;
  q: string;
}

const hrefFor = (filters: Filters, page: number) => {
  const params = new URLSearchParams();
  if (filters.status) params.set("status", filters.status);
  if (filters.stage) params.set("stage", filters.stage);
  if (filters.track) params.set("track", filters.track);
  if (filters.q) params.set("q", filters.q);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `/recruiter/intakes?${query}` : "/recruiter/intakes";
};

export async function IntakesContent({ searchParams }: { searchParams: Promise<Params> }) {
  await connection();
  const params = await searchParams;
  const filters: Filters = {
    status: Object.values(IntakeStatus).find((value) => value === first(params.status)) ?? "",
    stage: INTAKE_STAGE_FILTERS.find((value) => value === first(params.stage)) ?? "",
    track: Object.values(Track).find((value) => value === first(params.track)) ?? "",
    q: (first(params.q) ?? "").slice(0, 80),
  };

  return (
    <RecruiterPage
      title={list.title}
      intro={list.intro}
      actions={
        <Link
          href="/recruiter/intakes/new"
          className="nd-btn-wipe nd-btn-solid inline-flex items-center gap-2 font-(family-name:--font-rajdhani) sm:px-8"
        >
          <Plus size={18} aria-hidden className="relative" />
          <span>{list.create}</span>
        </Link>
      }
    >
      <IntakeList filters={filters} page={first(params.page)} />
    </RecruiterPage>
  );
}

async function IntakeList({ filters, page }: { filters: Filters; page: string | undefined }) {
  const result = await listBranchIntakes({
    status: filters.status || undefined,
    stage: filters.stage || undefined,
    track: filters.track || undefined,
    q: filters.q || undefined,
    page,
  });

  return (
    <>
      <div className="space-y-4">
        <FilterChips
          label={list.statusLabel}
          options={STATUS_OPTIONS}
          activeId={filters.status}
          hrefFor={(id) => hrefFor({ ...filters, status: id }, 1)}
        />
        <FilterChips
          label={list.stageLabel}
          options={STAGE_OPTIONS}
          activeId={filters.stage}
          hrefFor={(id) => hrefFor({ ...filters, stage: id }, 1)}
        />
        <FilterChips
          label={list.trackLabel}
          options={TRACK_OPTIONS}
          activeId={filters.track}
          hrefFor={(id) => hrefFor({ ...filters, track: id }, 1)}
        />
        <form action="/recruiter/intakes" className="flex flex-wrap gap-3">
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

      <ResultCount page={result} noun={list.noun} />
      {result.items.length === 0 ? (
        <p className="mt-8 text-(--muted)">{list.empty}</p>
      ) : (
        <ul className="mt-3 divide-y divide-(--line) border-y border-(--line)">
          {result.items.map((intake) => {
            const timing =
              intake.status !== "PUBLISHED"
                ? null
                : intake.visibility === "OPEN"
                  ? list.open
                  : intake.visibility === "UPCOMING"
                    ? list.upcoming
                    : list.closed;
            return (
              <li
                key={intake.id}
                className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-5"
              >
                <div>
                  <Link
                    href={`/recruiter/intakes/${intake.id}`}
                    className="nd-sub font-(family-name:--font-rajdhani) text-xl font-bold uppercase tracking-tight"
                  >
                    {intake.title}
                  </Link>
                  <p className="mt-1 text-sm text-(--muted)">
                    {intake.code} · {text.track[intake.track]} · {formatDateTime(intake.opensAt)} to{" "}
                    {formatDateTime(intake.closesAt)} · {list.places(intake.quota)} ·{" "}
                    {list.applications(intake.applicationCount)}
                  </p>
                </div>
                <div className="flex items-center gap-3 text-xs font-bold uppercase tracking-wider">
                  <IntakeStatusBadge status={intake.status} />
                  {timing && <span className="border border-(--line) px-2.5 py-1">{timing}</span>}
                  {intake.currentStage && (
                    <span className="border border-(--line) px-2.5 py-1">
                      {list.atStage(stageName(intake.currentStage))}
                    </span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <PageNav
        page={result.page}
        pageCount={result.pageCount}
        hrefFor={(next) => hrefFor(filters, next)}
      />
    </>
  );
}
