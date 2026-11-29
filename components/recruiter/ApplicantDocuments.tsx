import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { formatDate } from "@/components/careers/intakes";
import type { DocumentKind } from "@/generated/prisma/enums";
import { messages } from "@/lib/messages/en";
import { listApplicationDocuments } from "@/lib/queries/documents";
import {
  getApplicantSummary,
  getSubmittedApplicantDetails,
} from "@/lib/queries/recruiter-applicant";
import { getApplicationSubmission } from "@/lib/queries/requirements";
import { ApplicantSubmission } from "./ApplicantSubmission";
import { IntakeWorkspace } from "./IntakeWorkspace";
import { SubmittedApplicantDetails } from "./SubmittedApplicantDetails";

const text = messages.recruiter.applicants;

export async function ApplicantDocuments({
  params,
}: {
  params: Promise<{ id: string; applicationId: string }>;
}) {
  await connection();
  const { id, applicationId } = await params;

  return (
    <IntakeWorkspace
      intakeId={id}
      active="applicants"
      trail={async (intake) => {
        const summary = await getApplicantSummary(intake.id, applicationId);
        return [
          { label: text.title, href: `/recruiter/intakes/${id}/applicants` },
          { label: summary?.applicantName ?? text.title },
        ];
      }}
    >
      {async (intake) => {
        const summary = await getApplicantSummary(intake.id, applicationId);
        const documents = await listApplicationDocuments(applicationId);
        const submission = await getApplicationSubmission(applicationId);
        const details = await getSubmittedApplicantDetails(intake.id, applicationId);
        if (!summary || !documents || !submission || !details) notFound();

        const byKind = (kind: DocumentKind) =>
          documents.documents.filter((document) => document.kind === kind);
        return (
          <div>
            <h2 className="font-(family-name:--font-rajdhani) text-3xl font-bold uppercase tracking-tight">
              {summary.applicantName}
            </h2>
            <p className="text-sm text-(--muted)">
              {summary.code} · {text.status[summary.status]} · {text.stage}:{" "}
              {messages.stage[summary.currentStage]}
            </p>

            <Link
              href={`/recruiter/applicants/${summary.applicantId}`}
              className="nd-sub mt-2 inline-block text-sm font-semibold"
            >
              {messages.recruiter.branchApplicants.allApplications}
            </Link>

            <SubmittedApplicantDetails details={details} />

            <h3 className="mt-8 font-(family-name:--font-rajdhani) text-2xl font-bold uppercase tracking-tight">
              {text.documentsTitle}
            </h3>
            <p className="mt-1 text-sm text-(--muted)">{text.documentsIntro}</p>

            {documents.documents.length === 0 && documents.missing.length === 0 ? (
              <p className="mt-4 text-(--muted)">{text.noDocuments}</p>
            ) : (
              <ul className="mt-4 divide-y divide-(--line) border-y border-(--line)">
                {(["IC_COPY", "ACADEMIC_CERTIFICATE", "PHOTO", "OTHER"] as const).map((kind) => {
                  const found = byKind(kind);
                  const missing = documents.missing.includes(kind);
                  if (found.length === 0 && !missing) return null;
                  return (
                    <li key={kind} className="py-4">
                      <p className="font-bold">{text.kind[kind]}</p>
                      {missing && <p className="text-(--danger)">{text.missing}</p>}
                      {found.map((document) => (
                        <p key={document.id} className="flex flex-wrap items-center gap-x-4">
                          <span>{document.fileName}</span>
                          <span className="text-sm text-(--muted)">
                            {formatDate(document.uploadedAt.toISOString().slice(0, 10))}
                          </span>
                          <a
                            href={`/api/documents/${document.id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="nd-sub text-sm font-semibold"
                          >
                            {text.view}
                          </a>
                        </p>
                      ))}
                    </li>
                  );
                })}
              </ul>
            )}
            <ApplicantSubmission submission={submission} />
          </div>
        );
      }}
    </IntakeWorkspace>
  );
}
