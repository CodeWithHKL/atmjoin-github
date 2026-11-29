import { UploadForm } from "@/components/documents/DocumentActions";
import type { DocumentKind, RequirementItem } from "@/generated/prisma/enums";
import { messages } from "@/lib/messages/en";

const text = messages.applyForm;

// One asked-for file: what is on record now, and the same upload control as the documents page
export function ApplyDocumentRow({
  item,
  required,
  documentKind,
  uploaded,
}: {
  item: RequirementItem;
  required: boolean;
  documentKind: DocumentKind;
  uploaded: { id: string; fileName: string } | null;
}) {
  return (
    <li className="py-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6">
        <h3 className="font-bold">{messages.requirements.item[item]}</h3>
        <span className={`text-sm ${required ? "font-semibold" : "text-(--muted)"}`}>
          {required ? text.required : text.optional}
        </span>
      </div>
      {messages.documents.kindHint[documentKind] && (
        <p className="text-sm text-(--muted)">{messages.documents.kindHint[documentKind]}</p>
      )}
      {uploaded ? (
        <p className="flex flex-wrap items-center gap-x-6">
          <span className="font-semibold">{text.uploaded(uploaded.fileName)}</span>
          <a
            href={`/api/documents/${uploaded.id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="nd-sub text-sm font-semibold"
          >
            {text.view}
          </a>
        </p>
      ) : (
        <p className={required ? "text-(--danger)" : "text-(--muted)"}>{text.notUploaded}</p>
      )}
      <UploadForm kind={documentKind} hasExisting={uploaded !== null} disabled={false} />
    </li>
  );
}
