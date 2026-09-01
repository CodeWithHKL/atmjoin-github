import type { ReactNode } from "react";
import { Breadcrumbs, type Crumb } from "@/components/portal/Breadcrumbs";
import { RecruiterGuard } from "./RecruiterGuard";

// Title row, optional intro and actions, then the page body, all behind the recruiter guard
export function RecruiterPage({
  title,
  intro,
  actions,
  breadcrumbs,
  children,
}: {
  title: string;
  intro?: string;
  actions?: ReactNode;
  breadcrumbs?: Crumb[];
  children: ReactNode;
}) {
  return (
    <RecruiterGuard>
      {breadcrumbs && (
        <div className="mb-4">
          <Breadcrumbs crumbs={breadcrumbs} />
        </div>
      )}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <h1 className="font-(family-name:--font-rajdhani) text-4xl font-bold uppercase leading-none tracking-tight sm:text-5xl">
          {title}
        </h1>
        {actions}
      </div>
      {intro && <p className="mt-3 max-w-2xl text-(--muted)">{intro}</p>}
      <div className="mt-8">{children}</div>
    </RecruiterGuard>
  );
}
