import Link from "next/link";
import { messages } from "@/lib/messages/en";
import type { MyProfile } from "@/lib/queries/profile";

const text = messages.applyForm;

// Identity and education are only changed on the profile page, never in the middle of applying
export function ApplicantDetailsSummary({ profile }: { profile: MyProfile }) {
  const rows: { label: string; value: string }[] = [
    { label: messages.profile.fullName, value: profile.fullName },
    { label: messages.profile.icNumber, value: profile.icNumber },
    { label: messages.profile.dateOfBirth, value: profile.dateOfBirth },
    { label: messages.profile.gender, value: messages.gender[profile.gender] },
    { label: text.citizen, value: profile.citizenMalaysian ? text.yes : text.no },
    { label: messages.profile.education, value: messages.education[profile.education] },
    ...(profile.cgpa !== null ? [{ label: text.cgpa, value: profile.cgpa.toFixed(2) }] : []),
  ];
  return (
    <section aria-labelledby="apply-details">
      <h2 id="apply-details" className="font-(family-name:--font-rajdhani) text-3xl font-bold uppercase tracking-tight">
        {text.detailsTitle}
      </h2>
      <p className="mt-2 text-(--muted)">{text.detailsIntro}</p>
      <dl className="mt-4">
        {rows.map((row) => (
          <div key={row.label} className="flex flex-wrap justify-between gap-x-6 gap-y-1 border-b border-(--line) py-3">
            <dt className="text-(--muted)">{row.label}</dt>
            <dd className="font-semibold">{row.value}</dd>
          </div>
        ))}
      </dl>
      <Link href="/profile" className="nd-sub mt-4 inline-block font-semibold">
        {text.editProfile}
      </Link>
    </section>
  );
}
