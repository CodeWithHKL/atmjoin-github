import { AnswerValue } from "@/components/requirements/AnswerValue";
import { messages } from "@/lib/messages/en";
import type { SubmittedItem } from "@/lib/queries/requirements";

const text = messages.recruiter.applicants;

// A file or an answer, as submitted
export function SubmittedValue({ entry }: { entry: SubmittedItem }) {
  if (entry.kind === "document") {
    if (!entry.document) return <p className="text-(--muted)">{text.notSubmitted}</p>;
    return (
      <p className="flex flex-wrap items-center gap-x-4">
        <span>{entry.document.fileName}</span>
        <a
          href={`/api/documents/${entry.document.id}`}
          target="_blank"
          rel="noopener noreferrer"
          className="nd-sub text-sm font-semibold"
        >
          {text.view}
        </a>
      </p>
    );
  }
  if (!entry.answered) return <p className="text-(--muted)">{text.notSubmitted}</p>;
  return <AnswerValue item={entry.item} value={entry.value} />;
}
