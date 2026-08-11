import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { getCurrentUser } from "@/lib/auth/authz";

// Shared frame for the signed-in applicant pages: sends visitors to log in and tells staff the page is not for them
export async function PortalPage({
  title,
  intro,
  notApplicant,
  children,
}: {
  title: string;
  intro?: string;
  notApplicant: string;
  children: ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <section className="px-6 py-12 sm:px-8 lg:px-12 lg:py-16">
      <div className="mx-auto max-w-5xl">
        <h1 className="font-(family-name:--font-rajdhani) text-4xl font-bold uppercase leading-none tracking-tight sm:text-5xl">
          {title}
        </h1>
        {user.role === "applicant" ? (
          <>
            {intro && <p className="mt-3 max-w-2xl text-(--muted)">{intro}</p>}
            <div className="mt-8">{children}</div>
          </>
        ) : (
          <p className="mt-3 text-(--muted)">{notApplicant}</p>
        )}
      </div>
    </section>
  );
}
