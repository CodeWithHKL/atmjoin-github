import { Suspense } from "react";
import { IntakeCardsContent } from "./IntakeCardsContent";

// The surrounding page stays static; only the intake list waits for the database
export function IntakeCards({ branch, track }: { branch?: string; track?: string }) {
  return (
    <Suspense fallback={<section className="min-h-96 border-t border-(--line)" aria-busy="true" />}>
      <IntakeCardsContent branch={branch} track={track} />
    </Suspense>
  );
}
