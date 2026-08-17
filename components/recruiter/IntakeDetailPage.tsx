import { connection } from "next/server";
import { IntakeOverview } from "./IntakeOverview";
import { IntakeWorkspace } from "./IntakeWorkspace";

export async function IntakeDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  return (
    <IntakeWorkspace intakeId={id} active="overview">
      {(intake) => <IntakeOverview intake={intake} />}
    </IntakeWorkspace>
  );
}
