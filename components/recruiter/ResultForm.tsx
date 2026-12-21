"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { enterStageResult, flagStageResult } from "@/app/actions/stage";
import { TextField, fieldClass } from "@/components/auth/TextField";
import { ActionFeedback, type ActionMessage } from "@/components/feedback/ActionFeedback";
import type { Stage } from "@/generated/prisma/enums";
import { messages } from "@/lib/messages/en";
import type { StageResultDetail } from "@/lib/queries/stages";
import { formatRunTime, parseRunTime } from "@/lib/run-time";
import { RunTimeField } from "./RunTimeField";

const text = messages.recruiter.stages;

const num = (value: string) => (value.trim() === "" ? Number.NaN : Number(value));
const str = (value: number | null | undefined) =>
  value === null || value === undefined ? "" : String(value);

// One form per stage, matching what the server accepts. Pass or fail for Aptitude, Medical and Physical is
// worked out by the server from the intake criteria; the recruiter only enters measurements.
export function ResultForm({
  applicationId,
  stage,
  detail,
}: {
  applicationId: string;
  stage: Stage;
  detail: StageResultDetail | null;
}) {
  const router = useRouter();
  const [outcome, setOutcome] = useState(
    detail?.outcome === "PASSED" || detail?.outcome === "FAILED" ? detail.outcome : "PASSED",
  );
  const [score, setScore] = useState(
    str(stage === "INTERVIEW" ? detail?.interviewScore : detail?.aptitudeScore),
  );
  const [heightCm, setHeightCm] = useState(str(detail?.heightCm));
  const [weightKg, setWeightKg] = useState(str(detail?.weightKg));
  const [fit, setFit] = useState(detail?.fitForService ?? true);
  const [doctorNote, setDoctorNote] = useState(detail?.doctorNote ?? "");
  const [runTime, setRunTime] = useState(
    typeof detail?.runSeconds === "number" ? formatRunTime(detail.runSeconds) : "",
  );
  const [pushUps, setPushUps] = useState(str(detail?.pushUps));
  const [sitUps, setSitUps] = useState(str(detail?.sitUps));
  const [remark, setRemark] = useState("");
  const [message, setMessage] = useState<ActionMessage | null>(null);
  const [pending, startTransition] = useTransition();

  const payload = () => {
    const base = { applicationId, remark: remark.trim() || null };
    switch (stage) {
      case "VERIFICATION":
        return { ...base, stage, outcome };
      case "APTITUDE":
        return { ...base, stage, score: num(score) };
      case "MEDICAL":
        return {
          ...base,
          stage,
          heightCm: num(heightCm),
          weightKg: num(weightKg),
          fitForService: fit,
          doctorNote: doctorNote.trim() || null,
        };
      case "PHYSICAL":
        return {
          ...base,
          stage,
          runSeconds: parseRunTime(runTime),
          pushUps: num(pushUps),
          sitUps: num(sitUps),
        };
      case "INTERVIEW":
        return {
          ...base,
          stage,
          score: num(score),
          outcome: outcome === "FAILED" ? "FAILED" : "PASSED",
        };
    }
  };

  const run = (action: () => ReturnType<typeof enterStageResult>, done: string) =>
    startTransition(async () => {
      const result = await action();
      if (result.ok) {
        setMessage({ ok: true, text: done });
        setRemark("");
        router.refresh();
        return;
      }
      setMessage({ ok: false, text: text.errors[result.error] ?? text.errors.invalid });
    });

  const id = `result-${applicationId}`;
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        run(() => enterStageResult(payload()), text.saved);
      }}
      className="space-y-4"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {(stage === "VERIFICATION" || stage === "INTERVIEW") && (
          <div>
            <label htmlFor={`${id}-outcome`} className="block text-sm font-semibold">
              {text.outcomeLabel}
            </label>
            <select
              id={`${id}-outcome`}
              value={outcome}
              onChange={(event) => setOutcome(event.target.value as typeof outcome)}
              className={fieldClass}
            >
              <option value="PASSED">{text.outcome.PASSED}</option>
              <option value="FAILED">{text.outcome.FAILED}</option>
              {stage === "VERIFICATION" && <option value="PENDING">{text.outcome.PENDING}</option>}
            </select>
          </div>
        )}
        {(stage === "APTITUDE" || stage === "INTERVIEW") && (
          <TextField
            id={`${id}-score`}
            type="number"
            min="0"
            max="100"
            label={text.score}
            value={score}
            onChange={(event) => setScore(event.target.value)}
          />
        )}
        {stage === "MEDICAL" && (
          <>
            <TextField
              id={`${id}-height`}
              type="number"
              label={text.heightCm}
              value={heightCm}
              onChange={(event) => setHeightCm(event.target.value)}
            />
            <TextField
              id={`${id}-weight`}
              type="number"
              step="0.1"
              label={text.weightKg}
              value={weightKg}
              onChange={(event) => setWeightKg(event.target.value)}
            />
            <label className="flex items-center gap-3 text-base font-semibold">
              <input
                type="checkbox"
                checked={fit}
                onChange={(event) => setFit(event.target.checked)}
                className="h-5 w-5 accent-(--accent)"
              />
              {text.fitForService}
            </label>
            <div className="sm:col-span-2">
              <TextField
                id={`${id}-note`}
                label={text.doctorNote}
                value={doctorNote}
                onChange={(event) => setDoctorNote(event.target.value)}
              />
            </div>
          </>
        )}
        {stage === "PHYSICAL" && (
          <>
            <div className="sm:col-span-2 sm:max-w-sm">
              <RunTimeField id={`${id}-run`} label={text.runTime} value={runTime} onChange={setRunTime} />
            </div>
            <TextField
              id={`${id}-pushups`}
              type="number"
              min="0"
              label={text.pushUps}
              value={pushUps}
              onChange={(event) => setPushUps(event.target.value)}
            />
            <TextField
              id={`${id}-situps`}
              type="number"
              min="0"
              label={text.sitUps}
              value={sitUps}
              onChange={(event) => setSitUps(event.target.value)}
            />
          </>
        )}
        <div className="sm:col-span-2">
          <TextField
            id={`${id}-remark`}
            label={text.remark}
            hint={text.remarkHint}
            value={remark}
            onChange={(event) => setRemark(event.target.value)}
            maxLength={500}
          />
        </div>
      </div>
      {(stage === "APTITUDE" || stage === "MEDICAL" || stage === "PHYSICAL") && (
        <p className="text-sm text-(--muted)">{text.derived}</p>
      )}
      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          disabled={pending}
          className="nd-btn-wipe nd-btn-solid font-(family-name:--font-rajdhani) disabled:opacity-60"
        >
          <span>{pending ? text.saving : text.save}</span>
        </button>
        <button
          type="button"
          disabled={pending}
          title={text.flagHelp}
          onClick={() =>
            run(
              () => flagStageResult({ applicationId, stage, remark: remark.trim() }),
              text.flagged,
            )
          }
          className="nd-btn-wipe font-(family-name:--font-rajdhani) disabled:opacity-60"
        >
          <span>{text.flag}</span>
        </button>
      </div>
      <ActionFeedback message={message} onClose={() => setMessage(null)} />
    </form>
  );
}
