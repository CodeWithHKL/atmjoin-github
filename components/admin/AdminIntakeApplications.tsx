import Link from "next/link";
import { ApplicationStatus } from "@/generated/prisma/enums";
import type { ApplicationSummary, OfferState } from "@/lib/analytics";
import { messages } from "@/lib/messages/en";
import { FactList } from "./FactList";

const text = messages.admin.intakes;
const OFFER_STATES: OfferState[] = ["PENDING", "ACCEPTED", "DECLINED", "NO_RESPONSE"];

// How the intake's applications stand, in counts, with the way to the people behind them
export function AdminIntakeApplications({
  intakeId,
  quota,
  summary,
}: {
  intakeId: string;
  quota: number;
  summary: ApplicationSummary;
}) {
  return (
    <div>
      <FactList
        rows={[
          { label: text.total, value: String(summary.total) },
          ...Object.values(ApplicationStatus).map((status) => ({
            label: text.applicationStatus[status],
            value: String(summary.byStatus[status]),
          })),
        ]}
      />
      {summary.byStatus.SELECTED > 0 && (
        <>
          <h3 className="mt-8 font-bold">{text.offersTitle}</h3>
          <p className="mt-1 text-sm text-(--muted)">{text.placesHeld(summary.placesHeld, quota)}</p>
          <FactList
            rows={OFFER_STATES.map((state) => ({
              label: text.offerState[state],
              value: String(summary.offers[state]),
            }))}
          />
        </>
      )}
      <Link
        href={`/admin/applicants?intakeId=${intakeId}`}
        className="nd-btn-wipe mt-6 inline-flex font-(family-name:--font-rajdhani) sm:px-8"
      >
        <span>{text.viewApplicants}</span>
      </Link>
    </div>
  );
}
