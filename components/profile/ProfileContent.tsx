import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getCurrentUser } from "@/lib/auth/authz";
import { messages } from "@/lib/messages/en";
import { getMyProfile } from "@/lib/queries/profile";
import { ProfileForm } from "./ProfileForm";

const text = messages.profile;

// Own data, so it is read per request and only for a signed-in applicant
export async function ProfileContent() {
  await connection();
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <section className="px-6 py-12 sm:px-8 lg:px-12 lg:py-16">
      <div className="mx-auto max-w-2xl">
        <h1 className="font-(family-name:--font-rajdhani) text-4xl font-bold uppercase leading-none tracking-tight sm:text-5xl">
          {text.title}
        </h1>
        {user.role === "applicant" ? (
          <>
            <p className="mt-3 text-(--muted)">{text.intro}</p>
            <p className="mt-2 text-(--muted)">{text.eligibilityNote}</p>
            <div className="mt-8">
              <ProfileForm profile={await getMyProfile()} />
            </div>
          </>
        ) : (
          <p className="mt-3 text-(--muted)">{text.notApplicant}</p>
        )}
      </div>
    </section>
  );
}
