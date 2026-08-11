import Link from "next/link";
import { connection } from "next/server";
import { PortalPage } from "@/components/portal/PortalPage";
import { Track, type DocumentKind } from "@/generated/prisma/enums";
import { requireApplicant } from "@/lib/auth/authz";
import { requiredDocumentKinds } from "@/lib/documents";
import { messages } from "@/lib/messages/en";
import { listMyDocuments, type DocumentInfo } from "@/lib/queries/documents";
import { RemoveButton, UploadForm } from "./DocumentActions";

const text = messages.documents;

// One list for every track today; derived from the rule so a per-track change shows up here by itself
const REQUIRED_KINDS: DocumentKind[] = [
  ...new Set(Object.values(Track).flatMap((track) => requiredDocumentKinds(track))),
];

function DocumentLine({ document, locked }: { document: DocumentInfo; locked: boolean }) {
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

export async function DocumentsContent() {
  await connection();
  return (
    <PortalPage title={text.title} intro={text.intro} notApplicant={messages.notApplicant}>
      <DocumentsList />
    </PortalPage>
  );
}

async function DocumentsList() {
  const applicant = await requireApplicant();
  if (!applicant.profileId) {
    return (
      <div className="border border-(--line) bg-(--sub) px-6 py-10">
        <p>{text.needProfile}</p>
        <Link
          href="/profile"
          className="nd-btn-wipe nd-btn-solid mt-4 inline-flex items-center font-(family-name:--font-rajdhani) sm:px-8"
        >
          <span>{text.profileLink}</span>
        </Link>
      </div>
    );
  }

  const { documents, locked } = await listMyDocuments();
  const ofKind = (kind: DocumentKind) => documents.filter((document) => document.kind === kind);
  const others = ofKind("OTHER");

  return (
    <div className="space-y-10">
      {locked && <p className="border border-(--line) bg-(--sub) px-5 py-4">{text.locked}</p>}

      <div>
        <h2 className="font-(family-name:--font-rajdhani) text-2xl font-bold uppercase tracking-tight">
          {text.requiredTitle}
        </h2>
        <ul className="mt-4 divide-y divide-(--line) border-y border-(--line)">
          {REQUIRED_KINDS.map((kind) => {
            const current = ofKind(kind)[0];
            return (
              <li key={kind} className="py-5">
                <h3 className="font-bold">{text.kind[kind]}</h3>
                {current ? (
                  <DocumentLine document={current} locked={locked} />
                ) : (
                  <p className="text-(--muted)">{text.missing}</p>
                )}
                <UploadForm
                  kind={kind}
                  hasExisting={Boolean(current)}
                  disabled={locked && Boolean(current)}
                />
              </li>
            );
          })}
        </ul>
      </div>

      <div>
        <h2 className="font-(family-name:--font-rajdhani) text-2xl font-bold uppercase tracking-tight">
          {text.otherTitle}
        </h2>
        <div className="mt-4 border-y border-(--line) py-5">
          {others.length > 0 ? (
            <ul className="space-y-3">
              {others.map((document) => (
                <li key={document.id}>
                  <DocumentLine document={document} locked={locked} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-(--muted)">{text.noOther}</p>
          )}
          <UploadForm kind="OTHER" hasExisting={false} disabled={false} />
        </div>
      </div>
    </div>
  );
}
