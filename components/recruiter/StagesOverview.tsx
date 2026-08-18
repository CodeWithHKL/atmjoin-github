import Link from "next/link";
import { connection } from "next/server";
import { messages } from "@/lib/messages/en";
import { getIntakeStageOverview } from "@/lib/queries/stages";
import { describeBlocker } from "./blockers";
import { IntakeWorkspace } from "./IntakeWorkspace";
import { FinalizeButton, ScheduleForm } from "./StageActions";

const text = messages.recruiter.stages;

export async function StagesOverview({ params }: { params: Promise<{ id: string }> }) {
  await connection();
  const { id } = await params;
  return (
    <IntakeWorkspace intakeId={id} active="stages">
      {async (intake) => {
        const stages = await getIntakeStageOverview(intake.id);
        if (!stages) return null;
        const published = intake.status === "PUBLISHED";
        return (
          <div>
            <p className="max-w-2xl text-(--muted)">{text.intro}</p>
            <ol className="mt-6 space-y-6">
              {stages.map((stage, index) => (
                <li key={stage.stage} className="border border-(--line) p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="font-(family-name:--font-rajdhani) text-2xl font-bold uppercase tracking-tight">
                      {index + 1}. {messages.stage[stage.stage]}
                    </h2>
                    <span className="border border-(--line) px-2.5 py-1 text-xs font-bold uppercase tracking-wider">
                      {stage.finalized ? text.finalized : text.open}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-(--muted)">
                    {text.counts(
                      stage.counts.PENDING,
                      stage.counts.PASSED,
                      stage.counts.FAILED,
                      stage.counts.FLAGGED,
                    )}
                  </p>

                  <div className="mt-5 grid gap-8 lg:grid-cols-2">
                    <div>
                      <h3 className="font-(family-name:--font-rajdhani) text-lg font-bold uppercase tracking-wide">
                        {text.schedule}
                      </h3>
                      <div className="mt-2">
                        <ScheduleForm
                          intakeId={intake.id}
                          stage={stage.stage}
                          initial={{
                            date: stage.scheduledOn,
                            time: stage.scheduledTime,
                            venue: stage.venue,
                          }}
                          disabled={stage.finalized}
                        />
                      </div>
                    </div>
                    <div className="space-y-4">
                      <Link
                        href={`/recruiter/intakes/${intake.id}/stages/${stage.stage.toLowerCase()}`}
                        className="nd-btn-wipe inline-flex items-center font-(family-name:--font-rajdhani) sm:px-8"
                      >
                        <span>{text.openWorklist}</span>
                      </Link>
                      {stage.stage === "INTERVIEW" ? (
                        <p className="text-sm text-(--muted)">{text.finalizeInSelection}</p>
                      ) : stage.finalized ? null : (
                        <div>
                          {stage.blockers.length > 0 ? (
                            <ul className="mb-3 list-disc pl-5 text-sm text-(--muted)">
                              {stage.blockers.map((blocker) => (
                                <li key={blocker.code}>{describeBlocker(blocker)}</li>
                              ))}
                            </ul>
                          ) : (
                            <p className="mb-3 text-sm font-semibold">{text.readyToFinalize}</p>
                          )}
                          <FinalizeButton
                            intakeId={intake.id}
                            stage={stage.stage}
                            disabled={!published || stage.blockers.length > 0}
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        );
      }}
    </IntakeWorkspace>
  );
}
