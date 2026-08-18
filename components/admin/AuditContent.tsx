import Link from "next/link";
import { connection } from "next/server";
import { formatWhen } from "@/components/notifications/describe";
import { PageNav } from "@/components/portal/PageNav";
import { Role } from "@/generated/prisma/enums";
import { messages } from "@/lib/messages/en";
import { listAuditLog } from "@/lib/queries/admin";
import { AdminPage } from "./AdminPage";

const text = messages.admin.audit;

type Params = { [key: string]: string | string[] | undefined };

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

interface Filters {
  action: string;
  entityType: string;
  actorRole: string;
  from: string;
  to: string;
}

const hrefFor = (filters: Filters, page: number) => {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) if (value) params.set(key, value);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `/admin/audit?${query}` : "/admin/audit";
};

const input = "mt-1.5 w-full border border-(--line) bg-(--bg) px-3 py-2 text-base";

export async function AuditContent({ searchParams }: { searchParams: Promise<Params> }) {
  await connection();
  const params = await searchParams;
  const date = (value: string | undefined) =>
    value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : "";
  const filters: Filters = {
    action: (first(params.action) ?? "").slice(0, 80),
    entityType: (first(params.entityType) ?? "").slice(0, 40),
    actorRole: Object.values(Role).find((value) => value === first(params.actorRole)) ?? "",
    from: date(first(params.from)),
    to: date(first(params.to)),
  };

  return (
    <AdminPage active="audit" title={text.title} intro={text.intro}>
      <form action="/admin/audit" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div>
          <label htmlFor="action" className="block text-sm font-semibold">
            {text.action}
          </label>
          <input
            id="action"
            name="action"
            defaultValue={filters.action}
            maxLength={80}
            className={input}
          />
        </div>
        <div>
          <label htmlFor="entityType" className="block text-sm font-semibold">
            {text.entityType}
          </label>
          <input
            id="entityType"
            name="entityType"
            defaultValue={filters.entityType}
            maxLength={40}
            className={input}
          />
        </div>
        <div>
          <label htmlFor="actorRole" className="block text-sm font-semibold">
            {text.role}
          </label>
          <select
            id="actorRole"
            name="actorRole"
            defaultValue={filters.actorRole}
            className={input}
          >
            <option value="">{text.anyRole}</option>
            {Object.values(Role).map((role) => (
              <option key={role} value={role}>
                {text.roles[role]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="from" className="block text-sm font-semibold">
            {text.from}
          </label>
          <input id="from" name="from" type="date" defaultValue={filters.from} className={input} />
        </div>
        <div>
          <label htmlFor="to" className="block text-sm font-semibold">
            {text.to}
          </label>
          <input id="to" name="to" type="date" defaultValue={filters.to} className={input} />
        </div>
        <div className="flex flex-wrap items-center gap-4 sm:col-span-2 lg:col-span-5">
          <button
            type="submit"
            className="nd-btn-wipe nd-btn-solid font-(family-name:--font-rajdhani) sm:px-8"
          >
            <span>{text.filter}</span>
          </button>
          <Link href="/admin/audit" className="nd-sub text-sm font-semibold">
            {text.clear}
          </Link>
        </div>
      </form>
      <div className="mt-8">
        <AuditTable filters={filters} page={first(params.page)} />
      </div>
    </AdminPage>
  );
}

async function AuditTable({ filters, page }: { filters: Filters; page: string | undefined }) {
  const result = await listAuditLog({
    action: filters.action || undefined,
    entityType: filters.entityType || undefined,
    actorRole: filters.actorRole || undefined,
    from: filters.from || undefined,
    to: filters.to || undefined,
    page,
  });
  if (result.items.length === 0) return <p className="text-(--muted)">{text.empty}</p>;

  return (
    <>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[56rem] text-left text-sm">
          <thead>
            <tr className="border-b border-(--line) text-(--muted)">
              <th scope="col" className="py-2 pr-4">
                {text.when}
              </th>
              <th scope="col" className="py-2 pr-4">
                {text.actor}
              </th>
              <th scope="col" className="py-2 pr-4">
                {text.what}
              </th>
              <th scope="col" className="py-2 pr-4">
                {text.entity}
              </th>
              <th scope="col" className="py-2 pr-4">
                {text.fields}
              </th>
              <th scope="col" className="py-2">
                {text.remark}
              </th>
            </tr>
          </thead>
          <tbody>
            {result.items.map((row) => (
              <tr key={row.id} className="border-b border-(--line) align-top">
                <td className="py-3 pr-4 whitespace-nowrap">{formatWhen(row.at)}</td>
                <td className="py-3 pr-4">
                  {row.actorEmail ?? text.system}
                  {row.actorRole && (
                    <span className="block text-(--muted)">{text.roles[row.actorRole]}</span>
                  )}
                </td>
                <td className="py-3 pr-4 font-semibold">{row.action}</td>
                <td className="py-3 pr-4">
                  {row.entityType}
                  <span className="block text-(--muted)">{row.entityId.slice(0, 12)}</span>
                </td>
                <td className="py-3 pr-4">{row.changedFields.join(", ")}</td>
                <td className="py-3">{row.remark}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <PageNav
        page={result.page}
        pageCount={result.pageCount}
        hrefFor={(next) => hrefFor(filters, next)}
      />
    </>
  );
}
