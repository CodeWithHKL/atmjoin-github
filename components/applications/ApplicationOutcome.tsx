import { formatDate } from "@/components/careers/intakes";
import { messages } from "@/lib/messages/en";
import type { MyApplicationRow } from "@/lib/queries/applications";
import type { MyProgress } from "@/lib/queries/stages";
import { OfferActions } from "./ApplicationActions";

const text = messages.applications;

export function ApplicationOutcome({ row, progress }: { row: MyApplicationRow; progress: MyProgress }) {
  switch (row.status) {
    case "REJECTED":
      return (
        <p>
          {progress.rejectedAtStage
            ? text.rejectedAt(messages.stage[progress.rejectedAtStage])
            : text.rejectedFinal}
        </p>
      );
    case "WITHDRAWN":
      return progress.cancelled ? (
        <div className="space-y-2">
          <p>{text.cancelledBy}</p>
          <p className="text-sm">
            <span className="font-semibold">{text.cancelReasonLabel}:</span> {progress.cancelled.reason}
          </p>
        </div>
      ) : (
        <p>{text.withdrawn}</p>
      );
    case "WAITLISTED":
      return <p>{text.waitlisted}</p>;
    case "SELECTED": {
      const deadline = progress.offer ? formatDate(progress.offer.deadline) : "";
      switch (progress.offer?.state) {
        case "ACCEPTED":
          return <p className="font-semibold">{text.selectedAccepted}</p>;
        case "DECLINED":
          return <p>{text.selectedDeclined}</p>;
        case "NO_RESPONSE":
          return <p>{text.selectedNoResponse(deadline)}</p>;
        default:
          return (
            <div>
              <p className="mb-4 font-semibold">{text.selectedPending(deadline)}</p>
              <OfferActions
                applicationId={row.id}
                applicationCode={row.code}
                intake={{ code: row.intakeCode, title: row.intakeTitle, branch: row.branch, track: row.track }}
              />
            </div>
          );
      }
    }
    case "IN_PROGRESS":
      return null;
  }
}
