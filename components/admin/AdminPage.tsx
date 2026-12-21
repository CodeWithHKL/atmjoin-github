import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { Breadcrumbs, type Crumb } from "@/components/portal/Breadcrumbs";
import { HeadingWithInfo } from "@/components/portal/HeadingWithInfo";
import { getCurrentUser } from "@/lib/auth/authz";
import { messages } from "@/lib/messages/en";

const text = messages.admin;

// Frame for every super admin screen (the sections are in the navbar). Visitors go to log in; anyone else is told it is not for them.
// Each query and action behind these pages still checks the role itself.
export async function AdminPage({
  title,
  intro,
  info,
  breadcrumbs,
  children,
}: {
  title: string;
  intro?: string;
  /** Extra detail shown by an info button beside the title. */
  info?: string;
  breadcrumbs?: Crumb[];
  children: ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const heading = (
    <h1 className="font-(family-name:--font-rajdhani) text-4xl font-bold uppercase leading-none tracking-tight [overflow-wrap:anywhere] sm:text-5xl">
      {title}
    </h1>
  );

  return (
    <section className="px-6 py-12 sm:px-8 lg:px-12 lg:py-16">
      <div className="mx-auto max-w-6xl">
        {user.role === "super_admin" ? (
          <>
            {breadcrumbs && (
              <div className="mb-4">
                <Breadcrumbs crumbs={breadcrumbs} />
              </div>
            )}
            {info ? (
              <HeadingWithInfo topic={title} info={info}>
                {heading}
              </HeadingWithInfo>
            ) : (
              heading
            )}
            {intro && <p className="mt-3 max-w-2xl text-(--muted)">{intro}</p>}
            <div className="mt-8">{children}</div>
          </>
        ) : (
          <p className="text-(--muted)">{text.notAdmin}</p>
        )}
      </div>
    </section>
  );
}
