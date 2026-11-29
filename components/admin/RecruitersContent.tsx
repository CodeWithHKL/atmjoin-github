import Link from "next/link";
import { connection } from "next/server";
import { formatDate } from "@/components/careers/intakes";
import { FilterChips } from "@/components/portal/FilterChips";
import { PageNav } from "@/components/portal/PageNav";
import { Branch } from "@/generated/prisma/enums";
import { toMalaysiaDateTime } from "@/lib/clock";
import { messages } from "@/lib/messages/en";
import { listRecruiters } from "@/lib/queries/admin";
import { AdminPage } from "./AdminPage";
import { CreateRecruiterForm } from "./RecruiterForms";

const text = messages.admin.recruiters;

type Params = { [key: string]: string | string[] | undefined };

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

const BRANCH_OPTIONS = [
  { id: "", label: text.all },
  ...Object.values(Branch).map((branch) => ({ id: branch, label: messages.admin.branch[branch] })),
];
const ACTIVE_OPTIONS = [
  { id: "", label: text.all },
  { id: "true", label: text.active },
  { id: "false", label: text.inactive },
];

interface Filters {
  branch: string;
  active: string;
  q: string;
}

const hrefFor = (filters: Filters, page: number) => {
  const params = new URLSearchParams();
  if (filters.branch) params.set("branch", filters.branch);
  if (filters.active) params.set("active", filters.active);
  if (filters.q) params.set("q", filters.q);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `/admin/recruiters?${query}` : "/admin/recruiters";
};

export async function RecruitersContent({ searchParams }: { searchParams: Promise<Params> }) {
  await connection();
  const params = await searchParams;
  const filters: Filters = {
    branch: Object.values(Branch).find((value) => value === first(params.branch)) ?? "",
    active: ["true", "false"].find((value) => value === first(params.active)) ?? "",
    q: (first(params.q) ?? "").slice(0, 80),
  };

  return (
    <AdminPage title={text.title} intro={text.intro}>
      <h2 className="font-(family-name:--font-rajdhani) text-2xl font-bold uppercase tracking-tight">
        {text.createTitle}
      </h2>
      <p className="mt-1 mb-4 max-w-2xl text-sm text-(--muted)">{text.createIntro}</p>
      <CreateRecruiterForm />
      <div className="mt-12 border-t border-(--line) pt-8">
        <RecruiterList filters={filters} page={first(params.page)} />
      </div>
    </AdminPage>
  );
}

async function RecruiterList({ filters, page }: { filters: Filters; page: string | undefined }) {
  const result = await listRecruiters({
    branch: filters.branch || undefined,
    active: filters.active || undefined,
    q: filters.q || undefined,
    page,
  });

  return (
    <>
      <div className="space-y-4">
        <FilterChips
          label={text.filterBranch}
          options={BRANCH_OPTIONS}
          activeId={filters.branch}
          hrefFor={(id) => hrefFor({ ...filters, branch: id }, 1)}
        />
        <FilterChips
          label={text.filterActive}
          options={ACTIVE_OPTIONS}
          activeId={filters.active}
          hrefFor={(id) => hrefFor({ ...filters, active: id }, 1)}
        />
        <form action="/admin/recruiters" className="flex flex-wrap gap-3">
          {filters.branch && <input type="hidden" name="branch" value={filters.branch} />}
          {filters.active && <input type="hidden" name="active" value={filters.active} />}
          <label htmlFor="q" className="sr-only">
            {text.search}
          </label>
          <input
            id="q"
            name="q"
            defaultValue={filters.q}
            placeholder={text.search}
            maxLength={80}
            className="w-full max-w-sm border border-(--line) bg-(--bg) px-3 py-2"
          />
          <button type="submit" className="nd-btn-wipe font-(family-name:--font-rajdhani)">
            <span>{text.searchButton}</span>
          </button>
        </form>
      </div>

      {result.items.length === 0 ? (
        <p className="mt-8 text-(--muted)">{text.empty}</p>
      ) : (
        <ul className="mt-8 divide-y divide-(--line) border-y border-(--line)">
          {result.items.map((recruiter) => (
            <li
              key={recruiter.id}
              className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-5"
            >
              <div>
                {/* Moving, deactivating and new passwords are on the recruiter's own page */}
                <Link href={`/admin/recruiters/${recruiter.id}`} className="nd-sub font-bold">
                  {recruiter.fullName}
                </Link>
                <p className="mt-1 text-sm">
                  {recruiter.serviceNumber} · {recruiter.email}
                </p>
                <p className="mt-1 text-sm text-(--muted)">
                  {messages.admin.branch[recruiter.branch]} ·{" "}
                  {recruiter.active ? text.active : text.inactive} ·{" "}
                  {text.createdOn(formatDate(toMalaysiaDateTime(recruiter.createdAt).slice(0, 10)))}
                </p>
              </div>
              <Link
                href={`/admin/recruiters/${recruiter.id}`}
                className="nd-sub text-sm font-semibold"
              >
                {text.open}
              </Link>
            </li>
          ))}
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
