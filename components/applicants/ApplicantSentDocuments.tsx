import { messages } from "@/lib/messages/en";
import type { ApplicantSentDocument } from "@/lib/queries/branch-applicants";

const text = messages.admin.applicants;

// The files sent with one application, for the super admin; each view is audited by the file route
export function ApplicantSentDocuments({ documents }: { documents: readonly ApplicantSentDocument[] }) {
  if (documents.length === 0) {
    return (
      <p className="mt-1 text-sm text-(--muted)">
        <span className="font-semibold">{text.documentsTitle}:</span> {text.noDocuments}
      </p>
    );
  }
  return (
    <div className="mt-1 text-sm">
      <p className="font-semibold">{text.documentsTitle}:</p>
      <ul className="mt-1 space-y-1">
        {documents.map((document) => (
          <li key={document.id} className="flex flex-wrap items-center gap-x-3">
            <span>{messages.recruiter.applicants.kind[document.kind]}</span>
            <span className="text-(--muted)">{document.fileName}</span>
            <a
              href={`/api/documents/${document.id}`}
              target="_blank"
              rel="noopener noreferrer"
              className="nd-sub font-semibold"
              aria-label={text.viewDocument(messages.recruiter.applicants.kind[document.kind])}
            >
              {messages.recruiter.applicants.view}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
