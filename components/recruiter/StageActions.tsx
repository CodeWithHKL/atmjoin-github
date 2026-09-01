"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { finalizeStage, setStageSchedule } from "@/app/actions/stage";
import { TextField } from "@/components/auth/TextField";
import { questionOptions } from "@/components/feedback/ask";
import { useFeedback } from "@/components/feedback/FeedbackProvider";
import { ActionFeedback, type ActionMessage } from "@/components/feedback/ActionFeedback";
import type { Stage } from "@/generated/prisma/enums";
import { messages } from "@/lib/messages/en";
import { describeBlocker } from "./blockers";

const text = messages.recruiter.stages;

export function FinalizeButton({
  intakeId,
  stage,
  disabled,
}: {
  intakeId: string;
  stage: Stage;
  disabled: boolean;
}) {
  const router = useRouter();
  const { confirm, notify } = useFeedback();
  const [message, setMessage] = useState<ActionMessage | null>(null);
  const [pending, startTransition] = useTransition();

  const finalize = async () => {
    const confirmed = await confirm(
      questionOptions(text.confirmFinalize(messages.stage[stage]), {
        confirmLabel: text.finalize,
        tone: "danger",
      }),
    );
    if (!confirmed) return;
    startTransition(async () => {
      const result = await finalizeStage({ intakeId, stage });
      if (result.ok) {
        setMessage(null);
        notify({ tone: "success", title: text.finalizeDone(result.advanced, result.rejected) });
        router.refresh();
        return;
      }
      setMessage({
        ok: false,
        text:
          result.error === "blocked"
            ? result.blockers.map(describeBlocker).join(" ")
            : text.errors[result.error],
      });
    });
  };

  return (
    <div>
      <button
        type="button"
        disabled={disabled || pending}
        onClick={finalize}
        className="nd-btn-wipe nd-btn-solid font-(family-name:--font-rajdhani) disabled:opacity-50 sm:px-8"
      >
        <span>{pending ? text.finalizing : text.finalize}</span>
      </button>
      <ActionFeedback message={message} onClose={() => setMessage(null)} />
    </div>
  );
}

export function ScheduleForm({
  intakeId,
  stage,
  initial,
  disabled,
}: {
  intakeId: string;
  stage: Stage;
  initial: { date: string | null; time: string | null; venue: string | null };
  disabled: boolean;
}) {
  const router = useRouter();
  const [date, setDate] = useState(initial.date ?? "");
  const [time, setTime] = useState(initial.time ?? "");
  const [venue, setVenue] = useState(initial.venue ?? "");
  const [message, setMessage] = useState<ActionMessage | null>(null);
  const [pending, startTransition] = useTransition();

  const save = () =>
    startTransition(async () => {
      // Empty boxes clear the value, which brings back "TBA" for applicants
      const result = await setStageSchedule({
        intakeId,
        stage,
        scheduledOn: date || null,
        scheduledTime: time || null,
        venue: venue.trim() || null,
      });
      if (result.ok) {
        setMessage({ ok: true, text: text.scheduleSaved });
        router.refresh();
        return;
      }
      setMessage({ ok: false, text: text.errors[result.error] ?? text.errors.invalid });
    });

  const id = `schedule-${stage}`;
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
      className="space-y-4"
    >
      <p className="text-sm text-(--muted)">{text.scheduleHelp}</p>
      <div className="grid gap-4 sm:grid-cols-3">
        <TextField
          id={`${id}-date`}
          type="date"
          label={text.date}
          value={date}
          onChange={(event) => setDate(event.target.value)}
          disabled={disabled}
        />
        <TextField
          id={`${id}-time`}
          type="time"
          label={text.time}
          value={time}
          onChange={(event) => setTime(event.target.value)}
          disabled={disabled}
        />
        <TextField
          id={`${id}-venue`}
          label={text.venue}
          value={venue}
          onChange={(event) => setVenue(event.target.value)}
          disabled={disabled}
        />
      </div>
      <button
        type="submit"
        disabled={disabled || pending}
        className="nd-btn-wipe font-(family-name:--font-rajdhani) disabled:opacity-50"
      >
        <span>{text.saveSchedule}</span>
      </button>
      <ActionFeedback message={message} onClose={() => setMessage(null)} />
    </form>
  );
}
