import Link from "next/link";
import { Track, type DocumentKind } from "@/generated/prisma/enums";
import { requireApplicant } from "@/lib/auth/authz";
import { CATALOGUE_DOCUMENT_KINDS, requiredDocumentKinds } from "@/lib/documents";
import { messages } from "@/lib/messages/en";
import { listMyDocuments } from "@/lib/queries/documents";
import { UploadForm } from "./DocumentActions";
import { DocumentLine } from "./DocumentLine";

const text = messages.documents;

// One list for every track today; derived from the rule so a per-track change shows up here by itself
const REQUIRED_KINDS: DocumentKind[] = [
  ...new Set(Object.values(Track).flatMap((track) => requiredDocumentKinds(track))),
];

export async function DocumentsList() {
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
                {text.kindHint[kind] && <p className="text-sm text-(--muted)">{text.kindHint[kind]}</p>}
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
          {text.catalogueTitle}
        </h2>
        <p className="mt-1 max-w-2xl text-sm text-(--muted)">{text.catalogueIntro}</p>
        <ul className="mt-4 divide-y divide-(--line) border-y border-(--line)">
          {CATALOGUE_DOCUMENT_KINDS.map((kind) => {
            const current = ofKind(kind)[0];
            return (
              <li key={kind} className="py-5">
                <h3 className="font-bold">{text.kind[kind]}</h3>
                {text.kindHint[kind] && <p className="text-sm text-(--muted)">{text.kindHint[kind]}</p>}
                {current ? (
                  // Not covered by the verified-evidence lock: submitted applications keep their own copy
                  <DocumentLine document={current} locked={false} />
                ) : (
                  <p className="text-(--muted)">{text.missing}</p>
                )}
                <UploadForm kind={kind} hasExisting={Boolean(current)} disabled={false} />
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
