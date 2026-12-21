import { HeadingWithInfo } from "@/components/portal/HeadingWithInfo";
import { messages } from "@/lib/messages/en";
import type { SubmittedItem } from "@/lib/queries/requirements";
import { SubmittedValue } from "./SubmittedValue";

const text = messages.recruiter.applicants;

// The copy taken at apply time
export function ApplicantSubmission({ submission }: { submission: readonly SubmittedItem[] }) {
  if (submission.length === 0) return null;
  return (
    <section aria-labelledby="applicant-submission" className="mt-10">
      <HeadingWithInfo topic={text.submissionTitle} info={text.submissionInfo}>
        <h3
          id="applicant-submission"
          className="font-(family-name:--font-rajdhani) text-2xl font-bold uppercase tracking-tight"
        >
          {text.submissionTitle}
        </h3>
      </HeadingWithInfo>
      <ul className="mt-4 divide-y divide-(--line) border-y border-(--line)">
        {submission.map((entry) => (
          <li key={entry.item} className="py-4">
            <div className="flex flex-wrap items-baseline justify-between gap-x-6">
              <p className="font-bold">{messages.requirements.item[entry.item]}</p>
              <span className={`text-sm ${entry.required ? "font-semibold" : "text-(--muted)"}`}>
                {entry.required ? text.required : text.optional}
              </span>
            </div>
            <div className="mt-2">
              <SubmittedValue entry={entry} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
