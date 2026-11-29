import { messages } from "@/lib/messages/en";
import { INFO_ITEM_SCHEMAS, type InfoAnswer, type InfoItem } from "@/lib/requirements";

const text = messages.requirements;
const labels = messages.recruiter.applicants;

function assertNever(value: never): never {
  throw new Error(`Unhandled item: ${String(value)}`);
}

// A stored answer in plain words. Values are text nodes only, never HTML.
export function AnswerValue({ item, value }: { item: InfoItem; value: unknown }) {
  const parsed = INFO_ITEM_SCHEMAS[item].safeParse(value);
  if (!parsed.success) return <p className="text-(--muted)">{text.notAnswered}</p>;
  const answer = parsed.data;

  switch (item) {
    case "NEXT_OF_KIN": {
      const v = answer as InfoAnswer<"NEXT_OF_KIN">;
      return (
        <p>
          {v.name} ({text.relationship[v.relationship]}), {v.phone}
        </p>
      );
    }
    case "MARITAL_STATUS":
      return <p>{text.maritalStatus[(answer as InfoAnswer<"MARITAL_STATUS">).status]}</p>;
    case "SPM_RESULTS": {
      const v = answer as InfoAnswer<"SPM_RESULTS">;
      return (
        <div>
          <p>{labels.spmYear(v.year)}</p>
          <table className="mt-2 w-full max-w-sm text-sm">
            <thead>
              <tr className="border-b border-(--line) text-left text-(--muted)">
                <th scope="col" className="py-1 font-semibold">
                  {text.fields.subject}
                </th>
                <th scope="col" className="py-1 font-semibold">
                  {text.fields.grade}
                </th>
              </tr>
            </thead>
            <tbody>
              {v.subjects.map((entry) => (
                <tr key={entry.subject} className="border-b border-(--line)">
                  <td className="py-1">{entry.subject}</td>
                  <td className="py-1 font-semibold">{entry.grade}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }
    case "FIELD_OF_STUDY": {
      const v = answer as InfoAnswer<"FIELD_OF_STUDY">;
      return (
        <p>
          {v.field}, {v.institution}. {labels.graduated(v.graduationYear)}
        </p>
      );
    }
    case "DRIVING_LICENCE_CLASS":
      return <p>{(answer as InfoAnswer<"DRIVING_LICENCE_CLASS">).classes.join(", ")}</p>;
    case "DECLARATIONS": {
      const v = answer as InfoAnswer<"DECLARATIONS">;
      const questions = ["criminalRecord", "drugInvolvement", "bankruptcy", "chronicIllness"] as const;
      return (
        <div>
          <dl className="text-sm">
            {questions.map((question) => (
              <div key={question} className="flex justify-between gap-4 border-b border-(--line) py-1">
                <dt>{text.declaration[question]}</dt>
                <dd className="font-semibold">{v[question] ? labels.yes : labels.no}</dd>
              </div>
            ))}
          </dl>
          {v.details && <p className="mt-2 whitespace-pre-line">{v.details}</p>}
        </div>
      );
    }
    case "SPORTS_COCURRICULAR": {
      const v = answer as InfoAnswer<"SPORTS_COCURRICULAR">;
      return (
        <ul className="list-disc pl-5">
          {v.activities.map((entry) => (
            <li key={entry.activity}>
              {entry.activity} ({text.activityLevel[entry.level]})
            </li>
          ))}
        </ul>
      );
    }
    default:
      return assertNever(item);
  }
}
