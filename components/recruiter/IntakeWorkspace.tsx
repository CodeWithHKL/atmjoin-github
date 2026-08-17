import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import { messages } from "@/lib/messages/en";
import { getBranchIntake, type BranchIntakeDetail } from "@/lib/queries/recruiter-intake";
import { RecruiterGuard } from "./RecruiterGuard";

const text = messages.recruiter;

export type WorkspaceTab = "overview" | "stages" | "applicants" | "selection" | "announcements";

const TABS: { id: WorkspaceTab; label: string; path: string }[] = [
  { id: "overview", label: text.nav.overview, path: "" },
  { id: "stages", label: text.nav.stages, path: "/stages" },
  { id: "applicants", label: text.nav.applicants, path: "/applicants" },
  { id: "selection", label: text.nav.selection, path: "/selection" },
  { id: "announcements", label: text.nav.announcements, path: "/announcements" },
];

// One intake of the recruiter's branch, with its tabs. A missing or other-branch intake reads as not found.
export async function IntakeWorkspace({
  intakeId,
  active,
  children,
}: {
  intakeId: string;
  active: WorkspaceTab;
  children: (intake: BranchIntakeDetail) => ReactNode | Promise<ReactNode>;
}) {
  return (
    <RecruiterGuard>
      <WorkspaceBody intakeId={intakeId} active={active}>
        {children}
      </WorkspaceBody>
    </RecruiterGuard>
  );
}

async function WorkspaceBody({
  intakeId,
  active,
  children,
}: {
  intakeId: string;
  active: WorkspaceTab;
  children: (intake: BranchIntakeDetail) => ReactNode | Promise<ReactNode>;
}) {
  const intake = await getBranchIntake(intakeId);
  if (!intake) notFound();

  return (
    <div>
      <Link
        href="/recruiter/intakes"
        className="nd-sub inline-flex items-center gap-2 text-sm font-semibold text-(--muted)"
      >
        <ArrowLeft size={16} aria-hidden />
        {text.nav.back}
      </Link>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <h1 className="font-(family-name:--font-rajdhani) text-3xl font-bold uppercase leading-tight tracking-tight sm:text-4xl">
          {intake.input.title}
        </h1>
        <span className="border border-(--line) px-2.5 py-1 text-xs font-bold uppercase tracking-wider">
          {text.status[intake.status]}
        </span>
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

      <div className="mt-8">{await children(intake)}</div>
    </div>
  );
}
