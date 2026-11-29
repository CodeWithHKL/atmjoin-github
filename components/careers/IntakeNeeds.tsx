import { messages } from "@/lib/messages/en";
import type { RequirementRule } from "@/lib/requirements";

const text = messages.intakeDetail;

// The core every intake needs, then this intake's own extra items
export function IntakeNeeds({ requirements }: { requirements: readonly RequirementRule[] }) {
  return (
    <div>
      <header className="mb-4 max-w-2xl">
        <h2 className="font-(family-name:--font-rajdhani) text-3xl font-bold uppercase leading-none tracking-tight sm:text-4xl">
          {text.needsTitle}
        </h2>
        <p className="mt-2 text-(--muted)">{text.needsIntro}</p>
      </header>
      <p className="max-w-2xl">{text.needsCore}</p>
      {requirements.length > 0 && (
        <>
          <p className="mt-4 font-semibold">{text.needsExtra}</p>
          <ul className="mt-2">
            {requirements.map((rule) => (
              <li
                key={rule.item}
                className="flex flex-wrap justify-between gap-x-6 gap-y-1 border-b border-(--line) py-3"
              >
                <span>{messages.requirements.item[rule.item]}</span>
                <span className={rule.required ? "font-semibold" : "text-(--muted)"}>
                  {rule.required ? messages.requirements.required : messages.requirements.optional}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
