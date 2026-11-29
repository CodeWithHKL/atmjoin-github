import Link from "next/link";
import { connection } from "next/server";
import { Plus } from "lucide-react";
import { intakeQuery, readIntakeFilters } from "@/components/intakes/intake-filters";
import { StaffIntakeFilters } from "@/components/intakes/StaffIntakeFilters";
import { StaffIntakeResults } from "@/components/intakes/StaffIntakeResults";
import { getCurrentUser } from "@/lib/auth/authz";
import { messages } from "@/lib/messages/en";
import { listBranchIntakes } from "@/lib/queries/intakes";
import { RecruiterPage } from "./RecruiterPage";

const list = messages.recruiter.intakes;
const BASE = "/recruiter/intakes";

type Params = { [key: string]: string | string[] | undefined };

// The recruiter's own branch; the query holds them to it whatever the URL says
export async function IntakesContent({ searchParams }: { searchParams: Promise<Params> }) {
  await connection();
  // The frame turns away anyone else (log in, or "not for you"); load nothing for them
  const viewer = await getCurrentUser();
  if (viewer?.role !== "recruiter") return <RecruiterPage title={list.title}>{null}</RecruiterPage>;
  const params = await searchParams;
  const filters = { ...readIntakeFilters(params), branch: "" };
  const result = await listBranchIntakes(intakeQuery(filters, params.page));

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
      <StaffIntakeFilters basePath={BASE} filters={filters} allBranches={false} />
      <StaffIntakeResults basePath={BASE} filters={filters} result={result} allBranches={false} />
    </RecruiterPage>
  );
}
