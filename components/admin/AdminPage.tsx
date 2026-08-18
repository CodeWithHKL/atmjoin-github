import { redirect } from "next/navigation";
import Link from "next/link";
import type { ReactNode } from "react";
import { getCurrentUser } from "@/lib/auth/authz";
import { messages } from "@/lib/messages/en";

const text = messages.admin;

export type AdminTab = "metrics" | "recruiters" | "audit" | "settings" | "reveal";

const TABS: { id: AdminTab; label: string; href: string }[] = [
  { id: "metrics", label: text.nav.metrics, href: "/admin/metrics" },
  { id: "recruiters", label: text.nav.recruiters, href: "/admin/recruiters" },
  { id: "audit", label: text.nav.audit, href: "/admin/audit" },
  { id: "settings", label: text.nav.settings, href: "/admin/settings" },
  { id: "reveal", label: text.nav.reveal, href: "/admin/sensitive" },
];

// Frame for every super admin screen. Visitors go to log in; anyone else is told it is not for them.
// Each query and action behind these pages still checks the role itself.
export async function AdminPage({
  active,
  title,
  intro,
  children,
}: {
  active: AdminTab;
  title: string;
  intro?: string;
  children: ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <section className="px-6 py-12 sm:px-8 lg:px-12 lg:py-16">
      <div className="mx-auto max-w-6xl">
        {user.role === "super_admin" ? (
          <>
            <nav aria-label="Super admin sections" className="mb-8 border-b border-(--line)">
              <ul className="flex flex-wrap gap-x-6 gap-y-1">
                {TABS.map((tab) => (
                  <li key={tab.id}>
                    <Link
                      href={tab.href}
                      aria-current={tab.id === active ? "page" : undefined}
                      className={`inline-block border-b-4 py-3 text-sm font-bold uppercase tracking-wider ${
                        tab.id === active
                          ? "border-(--accent)"
                          : "border-transparent text-(--muted) hover:text-(--fg)"
                      }`}
                    >
                      {tab.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            <h1 className="font-(family-name:--font-rajdhani) text-4xl font-bold uppercase leading-none tracking-tight sm:text-5xl">
              {title}
            </h1>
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
