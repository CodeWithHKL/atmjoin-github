import { HeadingWithInfo } from "@/components/portal/HeadingWithInfo";
import { messages } from "@/lib/messages/en";
import { INFO_ITEMS, type InfoItem } from "@/lib/requirements";
import { ProfileAnswerItem } from "./ProfileAnswerItem";

const text = messages.profile;

// Catalogue answers live apart from the core profile form: they are optional and saved one by one
export function ProfileAnswers({
  hasProfile,
  answers,
}: {
  hasProfile: boolean;
  answers: Partial<Record<InfoItem, unknown>>;
}) {
  return (
    <section aria-labelledby="additional-details" className="mt-14">
      <HeadingWithInfo topic={text.additionalTitle} info={text.additionalInfo}>
        <h2
          id="additional-details"
          className="font-(family-name:--font-rajdhani) text-3xl font-bold uppercase tracking-tight"
        >
          {text.additionalTitle}
        </h2>
      </HeadingWithInfo>
      <p className="mt-2 text-(--muted)">{text.additionalIntro}</p>
      {hasProfile ? (
        <div className="mt-6 border-t border-(--line)">
          {INFO_ITEMS.map((item) => (
            <ProfileAnswerItem key={item} item={item} saved={answers[item] ?? null} />
          ))}
        </div>
      ) : (
        <p className="mt-6 border border-(--line) bg-(--sub) px-5 py-4">
          {text.additionalNeedsProfile}
        </p>
      )}
    </section>
  );
}
