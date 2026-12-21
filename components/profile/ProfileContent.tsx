import { redirect } from "next/navigation";
import { connection } from "next/server";
import { HeadingWithInfo } from "@/components/portal/HeadingWithInfo";
import { getCurrentUser } from "@/lib/auth/authz";
import { messages } from "@/lib/messages/en";
import { getMyProfile } from "@/lib/queries/profile";
import { getMyProfileAnswers } from "@/lib/queries/requirements";
import { ProfileAnswers } from "./ProfileAnswers";
import { ProfileForm } from "./ProfileForm";

const text = messages.profile;

// Own data, so it is read per request and only for a signed-in applicant
export async function ProfileContent() {
  await connection();
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const isApplicant = user.role === "applicant";
  const [profile, answers] = isApplicant
    ? await Promise.all([getMyProfile(), getMyProfileAnswers()])
    : [null, {}];

  const heading = (
    <h1 className="font-(family-name:--font-rajdhani) text-4xl font-bold uppercase leading-none tracking-tight sm:text-5xl">
      {text.title}
    </h1>
  );

  return (
    <section className="px-6 py-12 sm:px-8 lg:px-12 lg:py-16">
      <div className="mx-auto max-w-2xl">
        {isApplicant ? (
          <>
            <HeadingWithInfo topic={text.title} info={text.info}>
              {heading}
            </HeadingWithInfo>
            <p className="mt-3 text-(--muted)">{text.intro}</p>
            <div className="mt-8">
              <ProfileForm profile={profile} />
            </div>
            <ProfileAnswers hasProfile={profile !== null} answers={answers} />
          </>
        ) : (
          <>
            {heading}
            <p className="mt-3 text-(--muted)">{text.notApplicant}</p>
          </>
        )}
      </div>
    </section>
  );
}
