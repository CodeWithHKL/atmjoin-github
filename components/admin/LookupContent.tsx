import { connection } from "next/server";
import { messages } from "@/lib/messages/en";
import { lookUpApplication } from "@/lib/queries/admin";
import { AdminPage } from "./AdminPage";
import { LookupDetails } from "./LookupDetails";

const text = messages.admin.lookup;

type Params = { [key: string]: string | string[] | undefined };

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

// A plain GET search: the code is in the address, so the page can be reloaded or shared with a colleague
export async function LookupContent({ searchParams }: { searchParams: Promise<Params> }) {
  await connection();
  const code = (first((await searchParams).code) ?? "").slice(0, 40);
  const result = await lookUpApplication(code);

  return (
    <AdminPage active="lookup" title={text.title} intro={text.intro}>
      <form action="/admin/lookup" className="flex max-w-2xl flex-wrap items-end gap-4">
        <div className="min-w-60 flex-1">
          <label htmlFor="code" className="block text-sm font-semibold">
            {text.code}
          </label>
          <input
            id="code"
            name="code"
            defaultValue={code}
            autoComplete="off"
            maxLength={40}
            aria-describedby="code-hint"
            className="mt-1.5 w-full border border-(--line) bg-(--bg) px-3 py-2 text-base"
          />
          <p id="code-hint" className="mt-1 text-sm text-(--muted)">
            {text.codeHint}
          </p>
        </div>
        <button
          type="submit"
          className="nd-btn-wipe nd-btn-solid mb-7 font-(family-name:--font-rajdhani) sm:px-8"
        >
          <span>{text.search}</span>
        </button>
      </form>

      {result.state === "invalid" && (
        <p role="status" className="mt-6 text-(--danger)">
          {text.invalid}
        </p>
      )}
      {result.state === "not_found" && (
        <p role="status" className="mt-6">
          {text.notFound}
        </p>
      )}
      {result.state === "found" && <LookupDetails application={result.application} />}
    </AdminPage>
  );
}
