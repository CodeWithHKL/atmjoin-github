import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { getCurrentUser } from "@/lib/auth/authz";
import { messages } from "@/lib/messages/en";

// Visitors go to log in; anyone who is not a recruiter is told it is not for them. Every query behind the
// recruiter pages still checks role and branch itself, so this is a courtesy and not the protection.
export async function RecruiterGuard({ children }: { children: ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <section className="px-6 py-12 sm:px-8 lg:px-12 lg:py-16">
      <div className="mx-auto max-w-6xl">
        {user.role === "recruiter" ? (
          children
        ) : (
          <p className="text-(--muted)">{messages.recruiter.notRecruiter}</p>
        )}
      </div>
    </section>
  );
}
