import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import type { ReactNode } from "react";
import { HeadingWithInfo } from "@/components/portal/HeadingWithInfo";
import { MAX_ACTIVE_APPLICATIONS } from "@/lib/config";
import { requiredDocumentKinds } from "@/lib/documents";
import { messages } from "@/lib/messages/en";
import { listMyDocuments } from "@/lib/queries/documents";
import { getApplyPanelState, getPublicIntakeDetail } from "@/lib/queries/intake-detail";
import { getMyProfile } from "@/lib/queries/profile";
import { getApplyRequirements } from "@/lib/queries/requirements";
import { ApplicantDetailsSummary } from "./ApplicantDetailsSummary";
import { ApplyDocumentRow } from "./ApplyDocumentRow";
import { ApplyForm, type ApplyFormItem } from "./ApplyForm";

const text = messages.applyForm;
const buttonClass =
  "nd-btn-wipe nd-btn-solid mt-4 inline-flex items-center font-(family-name:--font-rajdhani) sm:px-8";

// Read per request: who is applying, whether the intake is open and the applicant's own saved answers
export async function ApplyFormContent({ params }: { params: Promise<{ code: string }> }) {
  await connection();
  const { code } = await params;
  const detail = await getPublicIntakeDetail(code);
  if (!detail) notFound();
  const state = await getApplyPanelState(detail.id);
  if (state.kind === "visitor") redirect("/login");

  let body: ReactNode;
  if (state.kind === "staff") {
    body = <p>{text.staff}</p>;
  } else if (!state.hasProfile) {
    body = (
      <>
        <p>{text.needsProfile}</p>
        <Link href="/profile" className={buttonClass}>
          <span>{text.profileLink}</span>
        </Link>
      </>
    );
  } else if (state.alreadyApplied) {
    body = (
      <>
        <p>{text.alreadyApplied}</p>
        <Link href="/applications" className={buttonClass}>
          <span>{text.myApplications}</span>
        </Link>
      </>
    );
  } else if (detail.visibility !== "OPEN") {
    body = <p>{text.notOpen}</p>;
  } else if (state.activeCount >= MAX_ACTIVE_APPLICATIONS) {
    body = (
      <>
        <p>{messages.intakeDetail.applyLimitReached}</p>
        <Link href="/applications" className={buttonClass}>
          <span>{text.myApplications}</span>
        </Link>
      </>
    );
  } else {
    const [profile, needs, library] = await Promise.all([
      getMyProfile(),
      getApplyRequirements(detail.id),
      listMyDocuments(),
    ]);
    if (!profile || !needs) notFound();
    // Every application carries the core documents; the intake may ask for more from the catalogue
    const core = requiredDocumentKinds(detail.track).map((kind) => {
      const found = library.documents.find((document) => document.kind === kind);
      return { kind, uploaded: found ? { id: found.id, fileName: found.fileName } : null };
    });
    const others = library.documents.filter((document) => document.kind === "OTHER");
    const documents = needs.flatMap((need) => (need.kind === "document" ? [need] : []));
    const information: ApplyFormItem[] = needs.flatMap((need) =>
      need.kind === "info"
        ? [{ item: need.item, required: need.required, prefill: need.prefill }]
        : [],
    );
    body = (
      <div className="space-y-12">
        <ApplicantDetailsSummary profile={profile} />
        <section aria-labelledby="apply-documents">
          <HeadingWithInfo topic={text.documentsTitle} info={text.documentsInfo}>
            <h2
              id="apply-documents"
              className="font-(family-name:--font-rajdhani) text-3xl font-bold uppercase tracking-tight"
            >
              {text.documentsTitle}
            </h2>
          </HeadingWithInfo>
          <p className="mt-2 text-(--muted)">{text.documentsIntro}</p>
          <ul className="mt-4 divide-y divide-(--line) border-y border-(--line)">
            {core.map((entry) => (
              <ApplyDocumentRow
                key={entry.kind}
                label={messages.documents.kind[entry.kind]}
                required
                documentKind={entry.kind}
                uploaded={entry.uploaded}
              />
            ))}
            {documents.map((need) => (
              <ApplyDocumentRow
                key={need.item}
                label={messages.requirements.item[need.item]}
                required={need.required}
                documentKind={need.documentKind}
                uploaded={need.uploaded}
              />
            ))}
          </ul>
          {others.length > 0 && (
            <div className="mt-4">
              <p className="text-(--muted)">{text.otherDocuments}</p>
              <ul className="mt-1 list-disc pl-6">
                {others.map((document) => (
                  <li key={document.id}>{document.fileName}</li>
                ))}
              </ul>
            </div>
          )}
          <Link href="/documents" className="nd-sub mt-4 inline-block text-sm font-semibold">
            {text.manageDocuments}
          </Link>
        </section>
        <ApplyForm
          intakeId={detail.id}
          intake={{
            code: detail.code,
            title: detail.title,
            branch: detail.branch,
            track: detail.track,
            location: detail.location,
            closesAt: detail.closesAt,
          }}
          items={information}
          missingDocuments={core.flatMap((entry) => (entry.uploaded ? [] : [entry.kind]))}
        />
      </div>
    );
  }

  return (
    <section className="px-6 py-12 sm:px-8 lg:px-12 lg:py-16">
      <div className="mx-auto max-w-3xl">
        <Link href={`/careers/intakes/${detail.code}`} className="nd-sub text-sm font-semibold">
          {text.backToIntake}
        </Link>
        <h1 className="mt-4 font-(family-name:--font-rajdhani) text-4xl font-bold uppercase leading-none tracking-tight sm:text-5xl">
          {text.title(detail.title)}
        </h1>
        <div className="mt-10">{body}</div>
      </div>
    </section>
  );
}
