import { connection } from "next/server";
import { intakeQuery, readIntakeFilters } from "@/components/intakes/intake-filters";
import { StaffIntakeFilters } from "@/components/intakes/StaffIntakeFilters";
import { StaffIntakeResults } from "@/components/intakes/StaffIntakeResults";
import { getCurrentUser } from "@/lib/auth/authz";
import { messages } from "@/lib/messages/en";
import { listAllIntakes } from "@/lib/queries/intakes";
import { AdminPage } from "./AdminPage";

const text = messages.admin.intakes;
const BASE = "/admin/intakes";

type Params = { [key: string]: string | string[] | undefined };

// Every branch's intakes, read-only; the query checks the super admin role again
export async function AdminIntakesContent({ searchParams }: { searchParams: Promise<Params> }) {
  await connection();
  // The frame turns away anyone else (log in, or "not for you"); load nothing for them
  const viewer = await getCurrentUser();
  if (viewer?.role !== "super_admin") return <AdminPage title={text.title}>{null}</AdminPage>;
  const params = await searchParams;
  const filters = readIntakeFilters(params);
  const result = await listAllIntakes(intakeQuery(filters, params.page));

  return (
    <AdminPage title={text.title} intro={text.intro}>
      <StaffIntakeFilters basePath={BASE} filters={filters} allBranches />
      <StaffIntakeResults basePath={BASE} filters={filters} result={result} allBranches />
    </AdminPage>
  );
}
