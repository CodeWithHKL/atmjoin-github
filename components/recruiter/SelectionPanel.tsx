import { connection } from "next/server";
import type { SearchParams } from "@/components/portal/search-params";
import { IntakeWorkspace } from "./IntakeWorkspace";
import { SelectionFinalized } from "./SelectionFinalized";
import { SelectionPreview } from "./SelectionPreview";

export async function SelectionPanel({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<SearchParams>;
}) {
  await connection();
  const { id } = await params;
  const query = await searchParams;

  return (
    <IntakeWorkspace intakeId={id} active="selection">
      {async (intake) =>
        intake.interviewFinalized ? (
          <SelectionFinalized
            intakeId={intake.id}
            published={intake.status === "PUBLISHED"}
            query={query}
          />
        ) : (
          <SelectionPreview
            intakeId={intake.id}
            published={intake.status === "PUBLISHED"}
            query={query}
          />
        )
      }
    </IntakeWorkspace>
  );
}
