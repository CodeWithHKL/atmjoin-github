import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Breadcrumbs, type Crumb } from "@/components/portal/Breadcrumbs";
import { messages } from "@/lib/messages/en";
import { getBranchIntake, type BranchIntakeDetail } from "@/lib/queries/recruiter-intake";
import { IntakeStatusBadge } from "./IntakeStatusBadge";
import { RecruiterGuard } from "./RecruiterGuard";

const text = messages.recruiter;

export type WorkspaceTab = "overview" | "stages" | "applicants" | "selection" | "announcements" | "analytics";

const TABS: { id: WorkspaceTab; label: string; path: string }[] = [
  { id: "overview", label: text.nav.overview, path: "" },
  { id: "stages", label: text.nav.stages, path: "/stages" },
  { id: "applicants", label: text.nav.applicants, path: "/applicants" },
  { id: "selection", label: text.nav.selection, path: "/selection" },
  { id: "announcements", label: text.nav.announcements, path: "/announcements" },
  { id: "analytics", label: text.nav.analytics, path: "/analytics" },
];

// Crumbs after the intake title: given as a list, or worked out from the intake when they need more of its data
type Trail = Crumb[] | ((intake: BranchIntakeDetail) => Crumb[] | Promise<Crumb[]>);

// One intake of the recruiter's branch, with its tabs. A missing or other-branch intake reads as not found.
// Without a trail, the breadcrumb ends at the active tab.
export async function IntakeWorkspace({
  intakeId,
  active,
  trail,
  children,
}: {
  intakeId: string;
  active: WorkspaceTab;
  trail?: Trail;
  children: (intake: BranchIntakeDetail) => ReactNode | Promise<ReactNode>;
}) {
  return (
    <RecruiterGuard>
      <WorkspaceBody intakeId={intakeId} active={active} trail={trail}>
        {children}
      </WorkspaceBody>
    </RecruiterGuard>
  );
}

async function WorkspaceBody({
  intakeId,
  active,
  trail,
  children,
}: {
  intakeId: string;
  active: WorkspaceTab;
  trail?: Trail;
  children: (intake: BranchIntakeDetail) => ReactNode | Promise<ReactNode>;
}) {
  const intake = await getBranchIntake(intakeId);
  if (!intake) notFound();

  const base = `/recruiter/intakes/${intake.id}`;
  const tab = TABS.find((candidate) => candidate.id === active);
  const rest: Crumb[] =
    typeof trail === "function"
      ? await trail(intake)
      : (trail ?? (active === "overview" || !tab ? [] : [{ label: tab.label }]));
  const crumbs: Crumb[] = [
    { label: text.intakes.title, href: "/recruiter/intakes" },
    // The intake's own page is a link only when the trail goes deeper
    { label: intake.input.title, href: rest.length > 0 ? base : undefined },
    ...rest,
  ];

  return (
    <div>
      <Breadcrumbs crumbs={crumbs} />
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <h1 className="font-(family-name:--font-rajdhani) text-3xl font-bold uppercase leading-tight tracking-tight sm:text-4xl">
          {intake.input.title}
        </h1>
        <IntakeStatusBadge status={intake.status} />
      </div>
      <p className="mt-1 text-sm text-(--muted)">
        {intake.code} · {text.track[intake.input.track]}
      </p>

      <nav aria-label="Intake sections" className="mt-6 border-b border-(--line)">
        <ul className="flex flex-wrap gap-x-6 gap-y-1">
          {TABS.map((tab) => (
            <li key={tab.id}>
              <Link
                href={`/recruiter/intakes/${intake.id}${tab.path}`}
                aria-current={tab.id === active ? "true" : undefined}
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

      <div className="mt-8">{await children(intake)}</div>
    </div>
  );
}
