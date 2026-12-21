"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import {
  createIntake,
  updateIntake,
  type IntakeActionResult,
  type OverlappingIntake,
} from "@/app/actions/intake";
import { TextField, fieldClass } from "@/components/auth/TextField";
import { ActionFeedback } from "@/components/feedback/ActionFeedback";
import { Alert } from "@/components/feedback/Alert";
import { useFeedback } from "@/components/feedback/FeedbackProvider";
import { LockedBadge } from "./LockedBadge";
import { IntakeRequirementFields } from "./IntakeRequirementFields";
import type { EducationLevel, RequirementItem, Track } from "@/generated/prisma/enums";
import type { IntakeFieldLocks, LockReason } from "@/lib/intake-rules";
import { messages } from "@/lib/messages/en";
import { parseRunTime } from "@/lib/run-time";
import { defaultMaxAge, trackEducationRule } from "@/lib/track-rules";
import { intakeInputSchema } from "@/lib/validation/intake";
import type { RequirementRule } from "@/lib/requirements";
import { RunTimeField } from "./RunTimeField";
import {
  defaultIntakeInput,
  toFormValues,
  toRequirementLevels,
  toRequirementRules,
  type FormValues,
  type RequirementLevel,
} from "./intake-form-values";

const text = messages.recruiter.form;
const track = messages.recruiter.track;

const TRACKS = Object.keys(track) as Track[];
const FIELD_NAMES: string[] = Object.keys(toFormValues(defaultIntakeInput("2000-01-01")));

// An empty box becomes NaN, which the schema rejects with a clear message on that field
const num = (value: string) => (value.trim() === "" ? Number.NaN : Number(value));

function toInput(values: FormValues): unknown {
  return {
    title: values.title,
    track: values.track,
    quota: num(values.quota),
    opensAt: values.opensAt,
    closesAt: values.closesAt,
    location: values.location,
    weights: {
      academic: num(values.weightAcademic),
      aptitude: num(values.weightAptitude),
      physical: num(values.weightPhysical),
      interview: num(values.weightInterview),
    },
    ageMin: num(values.ageMin),
    ageMax: num(values.ageMax),
    minEducation: values.minEducation,
    minCgpa: trackEducationRule(values.track).requiresCgpa ? num(values.minCgpa) : null,
    aptitudePassScore: num(values.aptitudePassScore),
    minHeightCm: num(values.minHeightCm),
    bmiMin: num(values.bmiMin),
    bmiMax: num(values.bmiMax),
    benchmarks: {
      MALE: {
        maxRunSeconds: parseRunTime(values.maleRun),
        minPushUps: num(values.malePushUps),
        minSitUps: num(values.maleSitUps),
      },
      FEMALE: {
        maxRunSeconds: parseRunTime(values.femaleRun),
        minPushUps: num(values.femalePushUps),
        minSitUps: num(values.femaleSitUps),
      },
    },
  };
}

// Schema paths to the form field that shows the error
function fieldFor(path: readonly PropertyKey[]): keyof FormValues | "weights" | null {
  const [head, second, third] = path.map(String);
  if (head === "weights") return "weights";
  if (head === "benchmarks") {
    const prefix = second === "MALE" ? "male" : "female";
    const suffix =
      third === "maxRunSeconds" ? "Run" : third === "minPushUps" ? "PushUps" : "SitUps";
    return `${prefix}${suffix}` as keyof FormValues;
  }
  return FIELD_NAMES.includes(head) ? (head as keyof FormValues) : null;
}

function Section({
  title,
  intro,
  lockBadge,
  children,
}: {
  title: string;
  intro?: string;
  lockBadge?: ReactNode;
  children: ReactNode;
}) {
  return (
    <fieldset className="border-t border-(--line) pt-6">
      <legend className="font-(family-name:--font-rajdhani) text-2xl font-bold uppercase tracking-tight">
        {title}
        {lockBadge}
      </legend>
      {intro && <p className="mt-1 max-w-2xl text-sm text-(--muted)">{intro}</p>}
      <div className="mt-4 grid gap-5 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}

export function IntakeForm({
  mode,
  intakeId,
  initial,
  initialRequirements,
  locks,
}: {
  mode: "create" | "edit";
  intakeId?: string;
  initial: FormValues;
  initialRequirements: readonly RequirementRule[];
  locks: IntakeFieldLocks;
}) {
  const router = useRouter();
  const { notify } = useFeedback();
  const [values, setValues] = useState<FormValues>(initial);
  const [requirementLevels, setRequirementLevels] = useState(() => toRequirementLevels(initialRequirements));
  const [errors, setErrors] = useState<Partial<Record<keyof FormValues | "weights", string>>>({});
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [overlaps, setOverlaps] = useState<OverlappingIntake[]>([]);
  const [pending, startTransition] = useTransition();

  const set = <K extends keyof FormValues>(key: K, value: FormValues[K]) =>
    setValues((current) => ({ ...current, [key]: value }));
  const setRequirement = (item: RequirementItem, level: RequirementLevel) =>
    setRequirementLevels((current) => ({ ...current, [item]: level }));

  const rule = trackEducationRule(values.track);

  const criteriaLocked = locks.criteria !== null;
  const lockBadge = (reason: LockReason | null) =>
    reason ? <LockedBadge reason={text.lockReason[reason]} /> : null;
  const criteriaBadge = lockBadge(locks.criteria);
  // Fields that are normally editable are only locked when the whole intake is completed
  const completedBadge = lockBadge(locks.all ? "COMPLETED" : null);

  const changeTrack = (next: Track) => {
    const nextRule = trackEducationRule(next);
    setValues((current) => ({
      ...current,
      track: next,
      // A track decides which minimum education is allowed and whether a CGPA applies
      minEducation: nextRule.allowedMinimums.includes(current.minEducation)
        ? current.minEducation
        : nextRule.allowedMinimums[0],
      minCgpa: nextRule.requiresCgpa ? current.minCgpa || "2.50" : "",
      // Only follow the track default while the maximum age still holds the previous default
      ageMax:
        current.ageMax === String(defaultMaxAge(current.track))
          ? String(defaultMaxAge(next))
          : current.ageMax,
    }));
  };

  const show = (result: IntakeActionResult<{ intakeId?: string }>) => {
    if (result.ok) return false;
    if (result.error === "overlap") {
      setOverlaps(result.overlaps);
      return true;
    }
    setOverlaps([]);
    if (result.error === "edit_blocked")
      setMessage({ ok: false, text: text.editBlocked[result.reason] });
    else setMessage({ ok: false, text: text.errors[result.error] });
    return true;
  };

  const save = (acknowledgeOverlap: boolean) => {
    setMessage(null);
    const parsed = intakeInputSchema.safeParse(toInput(values));
    if (!parsed.success) {
      const next: Partial<Record<keyof FormValues | "weights", string>> = {};
      for (const issue of parsed.error.issues) {
        const field = fieldFor(issue.path);
        if (field && !next[field])
          next[field] = field === "maleRun" || field === "femaleRun" ? text.runTimeError : issue.message;
      }
      setErrors(next);
      setOverlaps([]);
      setMessage({ ok: false, text: text.fixErrors });
      return;
    }
    setErrors({});

    // Requirements are saved with the intake in one transaction. While they are locked they are
    // left out, so the server keeps the stored list.
    const requirements = criteriaLocked ? undefined : toRequirementRules(requirementLevels);
    startTransition(async () => {
      if (mode === "create") {
        const result = await createIntake(parsed.data, { acknowledgeOverlap, requirements });
        if (result.ok) {
          router.push(`/recruiter/intakes/${result.intakeId}`);
          return;
        }
        show(result);
        return;
      }
      const result = await updateIntake(intakeId ?? "", parsed.data, { acknowledgeOverlap, requirements });
      if (result.ok) {
        setOverlaps([]);
        // A toast, not the inline message: the page remounts this form from the stored values after
        // the refresh, which would wipe an inline message at once
        notify({ tone: "success", title: text.saved });
        router.refresh();
        return;
      }
      show(result);
    });
  };

  const error = (key: keyof FormValues | "weights") => errors[key];
  const total =
    num(values.weightAcademic) +
    num(values.weightAptitude) +
    num(values.weightPhysical) +
    num(values.weightInterview);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        save(false);
      }}
      noValidate
      className="space-y-8"
    >
      <Section title={text.sectionBasics}>
        <div className="sm:col-span-2">
          <TextField
            id="title"
            label={text.title}
            labelAddon={completedBadge}
            hint={text.titleHint}
            value={values.title}
            onChange={(event) => set("title", event.target.value)}
            error={error("title")}
          />
        </div>
        <div>
          <label htmlFor="track" className="block text-sm font-semibold">
            {text.track}
            {criteriaBadge}
          </label>
          <select
            id="track"
            value={values.track}
            onChange={(event) => changeTrack(event.target.value as Track)}
            disabled={criteriaLocked}
            className={fieldClass}
          >
            {TRACKS.map((value) => (
              <option key={value} value={value}>
                {track[value]}
              </option>
            ))}
          </select>
        </div>
        <TextField
          id="quota"
          type="number"
          min="1"
          label={text.quota}
          labelAddon={completedBadge}
          value={values.quota}
          onChange={(event) => set("quota", event.target.value)}
          error={error("quota")}
        />
        <div className="sm:col-span-2">
          <TextField
            id="location"
            label={text.location}
            labelAddon={completedBadge}
            value={values.location}
            onChange={(event) => set("location", event.target.value)}
            error={error("location")}
          />
        </div>
      </Section>

      <Section title={text.sectionDates}>
        <TextField
          id="opensAt"
          type="datetime-local"
          label={text.opensAt}
          labelAddon={lockBadge(locks.opensAt)}
          value={values.opensAt}
          onChange={(event) => set("opensAt", event.target.value)}
          disabled={locks.opensAt !== null}
          error={error("opensAt")}
        />
        <TextField
          id="closesAt"
          type="datetime-local"
          label={text.closesAt}
          labelAddon={completedBadge}
          hint={locks.closeCanOnlyShorten ? text.closeShortenOnly : undefined}
          value={values.closesAt}
          onChange={(event) => set("closesAt", event.target.value)}
          error={error("closesAt")}
        />
      </Section>

      <Section title={text.sectionCriteria} intro={text.sectionCriteriaIntro} lockBadge={criteriaBadge}>
        <TextField
          id="ageMin"
          type="number"
          label={text.ageMin}
          value={values.ageMin}
          onChange={(event) => set("ageMin", event.target.value)}
          disabled={criteriaLocked}
          labelAddon={criteriaBadge}
          error={error("ageMin")}
        />
        <TextField
          id="ageMax"
          type="number"
          label={text.ageMax}
          hint={text.ageMaxHint}
          value={values.ageMax}
          onChange={(event) => set("ageMax", event.target.value)}
          disabled={criteriaLocked}
          labelAddon={criteriaBadge}
          error={error("ageMax")}
        />
        <div>
          <label htmlFor="minEducation" className="block text-sm font-semibold">
            {text.minEducation}
            {criteriaBadge}
          </label>
          <select
            id="minEducation"
            value={values.minEducation}
            onChange={(event) => set("minEducation", event.target.value as EducationLevel)}
            disabled={criteriaLocked}
            className={fieldClass}
          >
            {rule.allowedMinimums.map((value) => (
              <option key={value} value={value}>
                {text.education[value]}
              </option>
            ))}
          </select>
          {error("minEducation") && (
            <p className="mt-1 text-sm font-semibold text-(--danger)">{error("minEducation")}</p>
          )}
        </div>
        {rule.requiresCgpa ? (
          <TextField
            id="minCgpa"
            type="number"
            step="0.01"
            min="0"
            max="4"
            label={text.minCgpa}
            value={values.minCgpa}
            onChange={(event) => set("minCgpa", event.target.value)}
            disabled={criteriaLocked}
            labelAddon={criteriaBadge}
            error={error("minCgpa")}
          />
        ) : (
          <div>
            <p className="block text-sm font-semibold">{text.minCgpa}</p>
            <p className="mt-3 text-sm text-(--muted)">{text.cgpaNotUsed}</p>
          </div>
        )}
        <TextField
          id="aptitudePassScore"
          type="number"
          label={text.aptitudePassScore}
          value={values.aptitudePassScore}
          onChange={(event) => set("aptitudePassScore", event.target.value)}
          disabled={criteriaLocked}
          labelAddon={criteriaBadge}
          error={error("aptitudePassScore")}
        />
        <TextField
          id="minHeightCm"
          type="number"
          label={text.minHeightCm}
          value={values.minHeightCm}
          onChange={(event) => set("minHeightCm", event.target.value)}
          disabled={criteriaLocked}
          labelAddon={criteriaBadge}
          error={error("minHeightCm")}
        />
        <TextField
          id="bmiMin"
          type="number"
          step="0.1"
          label={text.bmiMin}
          value={values.bmiMin}
          onChange={(event) => set("bmiMin", event.target.value)}
          disabled={criteriaLocked}
          labelAddon={criteriaBadge}
          error={error("bmiMin")}
        />
        <TextField
          id="bmiMax"
          type="number"
          step="0.1"
          label={text.bmiMax}
          value={values.bmiMax}
          onChange={(event) => set("bmiMax", event.target.value)}
          disabled={criteriaLocked}
          labelAddon={criteriaBadge}
          error={error("bmiMax")}
        />
      </Section>

      <Section title={text.sectionScoring} intro={text.sectionScoringIntro} lockBadge={criteriaBadge}>
        {(
          [
            ["weightAcademic", text.weightAcademic],
            ["weightAptitude", text.weightAptitude],
            ["weightPhysical", text.weightPhysical],
            ["weightInterview", text.weightInterview],
          ] as const
        ).map(([key, label]) => (
          <TextField
            key={key}
            id={key}
            type="number"
            min="0"
            max="100"
            label={label}
            value={values[key]}
            onChange={(event) => set(key, event.target.value)}
            disabled={criteriaLocked}
            labelAddon={criteriaBadge}
          />
        ))}
        <p
          className={`sm:col-span-2 text-sm font-semibold ${error("weights") ? "text-(--danger)" : "text-(--muted)"}`}
          aria-live="polite"
        >
          {Number.isNaN(total) ? "" : text.weightTotal(total)}
          {error("weights") ? ` · ${error("weights")}` : ""}
        </p>
      </Section>

      <Section title={text.sectionBenchmarks} intro={text.sectionBenchmarksIntro} lockBadge={criteriaBadge}>
        {(
          [
            ["male", text.male],
            ["female", text.female],
          ] as const
        ).map(([prefix, label]) => (
          <div key={prefix} className="space-y-4 border border-(--line) p-4">
            <h3 className="font-(family-name:--font-rajdhani) text-lg font-bold uppercase tracking-wide">
              {label}
            </h3>
            <RunTimeField
              id={`${prefix}Run`}
              label={text.runTime}
              value={values[`${prefix}Run`]}
              onChange={(value) => set(`${prefix}Run`, value)}
              disabled={criteriaLocked}
              labelAddon={criteriaBadge}
              error={error(`${prefix}Run`)}
            />
            <TextField
              id={`${prefix}PushUps`}
              type="number"
              min="0"
              label={text.pushUps}
              value={values[`${prefix}PushUps`]}
              onChange={(event) => set(`${prefix}PushUps`, event.target.value)}
              disabled={criteriaLocked}
              labelAddon={criteriaBadge}
              error={error(`${prefix}PushUps`)}
            />
            <TextField
              id={`${prefix}SitUps`}
              type="number"
              min="0"
              label={text.sitUps}
              value={values[`${prefix}SitUps`]}
              onChange={(event) => set(`${prefix}SitUps`, event.target.value)}
              disabled={criteriaLocked}
              labelAddon={criteriaBadge}
              error={error(`${prefix}SitUps`)}
            />
          </div>
        ))}
      </Section>

      <Section
        title={text.sectionRequirements}
        intro={text.sectionRequirementsIntro}
        lockBadge={criteriaBadge}
      >
        <IntakeRequirementFields
          levels={requirementLevels}
          onChange={setRequirement}
          locked={criteriaLocked}
          lockBadge={criteriaBadge}
        />
      </Section>

      {overlaps.length > 0 && (
        <Alert tone="warning" variant="fill">
          <p className="font-semibold">{text.overlapTitle}</p>
          <ul className="mt-2 list-disc pl-5">
            {overlaps.map((overlap) => (
              <li key={overlap.code}>
                {overlap.title} ({overlap.code})
              </li>
            ))}
          </ul>
          <button
            type="button"
            disabled={pending}
            onClick={() => save(true)}
            className="nd-btn-wipe mt-4 font-(family-name:--font-rajdhani) sm:px-8"
          >
            <span>{text.overlapConfirm}</span>
          </button>
        </Alert>
      )}

      <ActionFeedback message={message} onClose={() => setMessage(null)} />

      <button
        type="submit"
        disabled={pending}
        className="nd-btn-wipe nd-btn-solid font-(family-name:--font-rajdhani) disabled:opacity-60 sm:px-10"
      >
        <span>{pending ? text.saving : mode === "create" ? text.saveDraft : text.saveChanges}</span>
      </button>
    </form>
  );
}
