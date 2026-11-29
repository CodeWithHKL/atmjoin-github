import Image from "next/image";
import Link from "next/link";
import { branchContent } from "@/components/careers/intakes";
import { canWithdraw } from "@/lib/application-rules";
import { messages } from "@/lib/messages/en";
import type { MyApplicationRow } from "@/lib/queries/applications";
import type { MyProgress } from "@/lib/queries/stages";
import { WithdrawButton } from "./ApplicationActions";
import { ApplicationOutcome } from "./ApplicationOutcome";
import { ApplicationSchedule } from "./ApplicationSchedule";
import { ApplicationStatusBadge } from "./ApplicationStatusBadge";
import { StageStepper } from "./StageStepper";

const text = messages.applications;

// Everything shown comes from getMyProgress and listMyApplications: outcomes, schedule and offer, never scores or remarks
export function ApplicationCard({
  row,
  progress,
}: {
  row: MyApplicationRow;
  progress: MyProgress;
}) {
  const outcome = <ApplicationOutcome row={row} progress={progress} />;
  const branch = branchContent(row.branch);
  return (
    <li className="border border-(--line)">
      {/* The branch's own colour, as on the intake cards */}
      <div className="h-1.5" style={{ backgroundColor: branch.accent }} />
      <div className="p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="flex items-center gap-3 text-sm font-semibold">
            <Image
              src={branch.logo.src}
              alt=""
              width={branch.logo.width}
              height={branch.logo.height}
              className="h-10 w-auto"
            />
            {branch.name} ({branch.abbr})
          </span>
          <ApplicationStatusBadge status={row.status} />
        </div>

        <span className="mt-5 inline-block bg-(--accent) px-2.5 py-1 font-(family-name:--font-rajdhani) text-xs font-bold uppercase tracking-widest text-(--on-accent)">
          {messages.recruiter.track[row.track]}
        </span>
        <p className="mt-3 text-sm text-(--muted)">
          {text.applicationCode} {row.code}
        </p>
        <h2 className="font-(family-name:--font-rajdhani) text-2xl font-bold uppercase leading-tight tracking-tight sm:text-3xl">
          {row.intakeTitle}
        </h2>

        <div className="mt-6">
          <StageStepper steps={progress.steps} />
        </div>

        <div className="mt-6 space-y-6">
          <ApplicationSchedule progress={progress} />
          {outcome}
        </div>

        <div className="mt-6 flex flex-wrap items-start gap-x-8 gap-y-4">
          <Link
            href={`/careers/intakes/${row.intakeCode}`}
            className="nd-sub self-center text-sm font-semibold"
          >
            {text.viewIntake}
          </Link>
          {canWithdraw({
            status: row.status,
            currentStage: row.currentStage as MyProgress["currentStage"],
          }) && (
            <WithdrawButton
              applicationId={row.id}
              applicationCode={row.code}
              intake={{ code: row.intakeCode, title: row.intakeTitle, branch: row.branch, track: row.track }}
            />
          )}
        </div>
      </div>
    </li>
  );
}
