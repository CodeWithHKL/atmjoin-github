import { messages } from "@/lib/messages/en";
import type { DocumentInfo } from "@/lib/queries/documents";
import { RemoveButton } from "./DocumentActions";

const text = messages.documents;

export function DocumentLine({ document, locked }: { document: DocumentInfo; locked: boolean }) {
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-1">
      <span className="font-semibold">{text.uploaded(document.fileName)}</span>
      <span className="text-sm text-(--muted)">{text.size(document.sizeBytes)}</span>
      <a
        href={`/api/documents/${document.id}`}
        target="_blank"
        rel="noopener noreferrer"
        className="nd-sub text-sm font-semibold"
      >
        {text.view}
      </a>
      <RemoveButton documentId={document.id} disabled={locked} />
    </div>
  );
}
