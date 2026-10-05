import { connection } from "next/server";
import { messages } from "@/lib/messages/en";
import { AdminPage } from "./AdminPage";
import { MetricsView } from "./MetricsView";

const text = messages.admin.metrics;

type Params = { [key: string]: string | string[] | undefined };

export async function MetricsContent({ searchParams }: { searchParams: Promise<Params> }) {
  await connection();
  const params = await searchParams;
  return (
    <AdminPage active="metrics" title={text.title} intro={text.intro}>
      <MetricsView branches={params.branches} year={params.year} track={params.track} />
    </AdminPage>
  );
}
