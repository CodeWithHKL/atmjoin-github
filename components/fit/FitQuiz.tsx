"use client";

import Image from "next/image";
import { Suspense, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Clock, Info, UserCheck } from "lucide-react";
import { TextField } from "@/components/auth/TextField";
import { RevealHeading } from "@/components/site/RevealHeading";
import type { LucideIcon } from "lucide-react";
import { EducationLevel, type Branch } from "@/generated/prisma/enums";
import {
  FIT_BRANCH_QUESTIONS,
  FIT_TRACKS,
  parseAge,
  parseCgpa,
  scoreBranches,
  type FitAnswers,
  type OpenIntake,
} from "@/lib/fit";
import { messages } from "@/lib/messages/en";
import { FitResultCard } from "./FitResultCard";

const text = messages.findYourFit;
const FACT_ICONS: LucideIcon[] = [Clock, UserCheck, Info];
const EDUCATION_LEVELS = Object.values(EducationLevel);
// Questions answered with a typed number; the rest are choices
const NUMBER_PARSERS = { age: parseAge, cgpa: parseCgpa };
type NumberId = keyof typeof NUMBER_PARSERS;
// Photos used only on this page, so the quiz does not repeat what the other pages show.
// All public domain (U.S. military works) from Wikimedia Commons; sources in docs/decisions.md, 2026-11-29.
// A recruit on the right of the photo; on desktop the start card moves left so he stays in view
const INTRO_IMAGE = { src: "/fit/recruits.jpg", position: "80% 30%" };
const BRANCH_IMAGE: Record<Branch, { src: string; position: string }> = {
  ARMY: { src: "/fit/army.jpg", position: "50% 50%" },
  NAVY: { src: "/fit/navy.jpg", position: "50% 60%" },
  AIR_FORCE: { src: "/fit/air-force.jpg", position: "50% 40%" },
};

type Picks = Record<string, string[]>;

interface ChoiceStep {
  id: Exclude<keyof typeof text.questions, NumberId>;
  maxPicks: number;
  options: { value: string; label: string; hint?: string }[];
}
type FitStep = { id: NumberId; maxPicks: 1; options: null } | ChoiceStep;

// The CGPA question only appears for a degree, so the steps depend on the answers so far.
function buildSteps(picks: Picks): FitStep[] {
  const hasDegree = picks.education?.[0] === EducationLevel.DEGREE;
  return [
    { id: "age", maxPicks: 1, options: null },
    {
      id: "education",
      maxPicks: 1,
      options: EDUCATION_LEVELS.map((e) => ({ value: e, label: text.education[e] })),
    },
    ...(hasDegree ? [{ id: "cgpa" as const, maxPicks: 1 as const, options: null }] : []),
    {
      id: "preferredTrack",
      maxPicks: 1,
      options: FIT_TRACKS.map((t) => ({ value: t, ...text.preferredTrack[t] })),
    },
    ...FIT_BRANCH_QUESTIONS.map((q) => ({
      id: q.id as ChoiceStep["id"],
      maxPicks: q.maxPicks,
      options: q.options.map((o) => ({ value: o.id, label: text.options[q.id][o.id] })),
    })),
  ];
}

// Turns the picks into typed answers, checking every value against its list; null while incomplete.
function toAnswers(picks: Picks): FitAnswers | null {
  const age = parseAge(picks.age?.[0] ?? "");
  const education = EDUCATION_LEVELS.find((e) => e === picks.education?.[0]);
  const preferredTrack = FIT_TRACKS.find((t) => t === picks.preferredTrack?.[0]);
  if (age === null || !education || !preferredTrack) return null;
  // Ignore a CGPA typed before the education answer was changed
  const cgpa = education === EducationLevel.DEGREE ? parseCgpa(picks.cgpa?.[0] ?? "") : null;
  const branchPicks = Object.fromEntries(
    FIT_BRANCH_QUESTIONS.map((q) => [q.id, picks[q.id] ?? []]),
  );
  return { age, education, cgpa, preferredTrack, branchPicks };
}

export function FitQuiz({ openIntakes }: { openIntakes: Promise<OpenIntake[] | null> }) {
  const [phase, setPhase] = useState<"intro" | "quiz" | "result">("intro");
  const [stepIndex, setStepIndex] = useState(0);
  const [picks, setPicks] = useState<Picks>({});
  const [numberError, setNumberError] = useState<string | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  const steps = buildSteps(picks);
  const step = steps[Math.min(stepIndex, steps.length - 1)];
  const chosen = picks[step.id] ?? [];
  const isLast = stepIndex >= steps.length - 1;
  const answers = phase === "result" ? toAnswers(picks) : null;

  // Move focus to the new heading after each step, so screen readers announce it; not on first load.
  useEffect(() => {
    if (moved.current) headingRef.current?.focus();
  }, [phase, stepIndex]);

  const go = (nextPhase: typeof phase, nextIndex: number) => {
    moved.current = true;
    setNumberError(null);
    setPhase(nextPhase);
    setStepIndex(nextIndex);
  };

  const toggle = (value: string) => {
    setPicks((prev) => {
      const current = prev[step.id] ?? [];
      if (step.maxPicks === 1) return { ...prev, [step.id]: [value] };
      if (current.includes(value))
        return { ...prev, [step.id]: current.filter((v) => v !== value) };
      if (current.length >= step.maxPicks) return prev;
      return { ...prev, [step.id]: [...current, value] };
    });
  };

  const background = answers
    ? BRANCH_IMAGE[scoreBranches(answers.branchPicks)[0].branch]
    : INTRO_IMAGE;

  return (
    <div
      className={`relative isolate flex min-h-[calc(100dvh-4rem)] items-center justify-center overflow-hidden px-4 py-10 sm:px-8 xl:min-h-[calc(100dvh-88px)] ${
        phase === "intro" ? "lg:justify-start lg:px-16 xl:px-24" : ""
      }`}
    >
      <Image
        key={background.src}
        src={background.src}
        alt=""
        fill
        sizes="100vw"
        priority
        className="-z-20 animate-[fit-fade_0.6s_ease-out] object-cover"
        style={{ objectPosition: background.position }}
      />
      <div aria-hidden className="absolute inset-0 -z-10 bg-(--fit-scrim)" />

      <div
        className={`auth-glass w-full p-6 sm:p-10 ${phase === "intro" ? "max-w-xl" : "max-w-2xl"}`}
      >
        {phase === "intro" && (
          <>
            <RevealHeading
              as="h1"
              ref={headingRef}
              tabIndex={-1}
              className="font-(family-name:--font-rajdhani) text-4xl font-bold uppercase leading-none tracking-tight text-(--glass-fg) outline-none sm:text-6xl"
              text={text.pageTitle}
            />
            <p className="mt-4 text-lg text-(--glass-muted)">{text.intro}</p>
            <ul className="mt-6 flex flex-wrap gap-2">
              {text.facts.map((fact, i) => {
                const Icon = FACT_ICONS[i];
                return (
                  <li
                    key={fact}
                    className="flex items-center gap-2 border border-(--glass-field-border) px-3 py-1.5 text-sm font-semibold text-(--glass-fg)"
                  >
                    <Icon size={16} aria-hidden />
                    {fact}
                  </li>
                );
              })}
            </ul>
            <p className="mt-6 text-sm text-(--glass-muted)">{text.privacy}</p>
            <button
              type="button"
              className="nd-btn-wipe nd-btn-solid mt-8 inline-flex items-center gap-3 font-(family-name:--font-rajdhani) sm:px-10 sm:py-4 sm:text-base"
              onClick={() => go("quiz", 0)}
            >
              <span>{text.start}</span>
              <ArrowRight size={18} aria-hidden className="relative" />
            </button>
          </>
        )}

        {phase === "quiz" && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (chosen.length === 0) return;
              if (step.options === null && NUMBER_PARSERS[step.id](chosen[0]) === null) {
                setNumberError(text.numberError[step.id]);
                return;
              }
              if (isLast) go("result", stepIndex);
              else go("quiz", stepIndex + 1);
            }}
          >
            <p className="text-sm font-semibold uppercase tracking-wide text-(--glass-muted)">
              {text.progress(stepIndex + 1, steps.length)}
            </p>
            <div
              className="mt-2 h-1.5 w-full bg-(--glass-meter-track)"
              role="progressbar"
              aria-label={text.progress(stepIndex + 1, steps.length)}
              aria-valuemin={1}
              aria-valuemax={steps.length}
              aria-valuenow={stepIndex + 1}
            >
              <div
                className="h-full bg-(--glass-fg) transition-[width] duration-300"
                style={{ width: `${((stepIndex + 1) / steps.length) * 100}%` }}
              />
            </div>

            <fieldset className="mt-8">
              <legend className="contents">
                <h1
                  ref={headingRef}
                  tabIndex={-1}
                  className="font-(family-name:--font-rajdhani) text-3xl font-bold uppercase leading-tight tracking-tight text-(--glass-fg) outline-none sm:text-4xl"
                >
                  {text.questions[step.id]}
                </h1>
              </legend>
              {step.options === null ? (
                <div className="mt-6 max-w-xs">
                  <TextField
                    key={step.id}
                    id={`fit-${step.id}`}
                    label={text.numberLabel[step.id]}
                    tone="glass"
                    inputMode={step.id === "age" ? "numeric" : "decimal"}
                    autoComplete="off"
                    maxLength={step.id === "age" ? 2 : 4}
                    value={chosen[0] ?? ""}
                    onChange={(event) => {
                      const typed = event.target.value;
                      setNumberError(null);
                      setPicks((prev) => ({
                        ...prev,
                        [step.id]: typed.trim() === "" ? [] : [typed],
                      }));
                    }}
                    error={numberError ?? undefined}
                  />
                </div>
              ) : (
                <>
                  <p className="mt-2 text-sm text-(--glass-muted)">
                    {step.maxPicks === 1 ? text.pickOne : text.pickUpTo(step.maxPicks)}
                  </p>
                  <div className="mt-6 grid gap-3 sm:grid-cols-2">
                    {step.options.map((option) => {
                      const checked = chosen.includes(option.value);
                      const full = step.maxPicks > 1 && !checked && chosen.length >= step.maxPicks;
                      return (
                        <label
                          key={option.value}
                          className={`fit-option flex cursor-pointer items-start gap-3 border-2 p-4 text-(--glass-fg) ${
                            checked ? "border-(--glass-fg)" : "border-(--glass-field-border)"
                          } ${full ? "cursor-not-allowed opacity-60" : ""}`}
                        >
                          <input
                            type={step.maxPicks === 1 ? "radio" : "checkbox"}
                            name={step.id}
                            value={option.value}
                            checked={checked}
                            disabled={full}
                            onChange={() => toggle(option.value)}
                            className="mt-1 size-4 shrink-0 accent-(--glass-fg)"
                          />
                          <span>
                            <span className="block font-semibold">{option.label}</span>
                            {option.hint && (
                              <span className="mt-1 block text-sm text-(--glass-muted)">
                                {option.hint}
                              </span>
                            )}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </>
              )}
            </fieldset>

            <div className="mt-8 flex items-center justify-between gap-4">
              <button
                type="button"
                className="inline-flex items-center gap-2 font-(family-name:--font-rajdhani) font-semibold uppercase tracking-wide text-(--glass-fg) hover:underline"
                onClick={() => (stepIndex === 0 ? go("intro", 0) : go("quiz", stepIndex - 1))}
              >
                <ArrowLeft size={18} aria-hidden />
                {text.back}
              </button>
              <button
                type="submit"
                disabled={chosen.length === 0}
                className="nd-btn-wipe nd-btn-solid inline-flex items-center gap-3 font-(family-name:--font-rajdhani) disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span>{isLast ? text.seeResult : text.next}</span>
                <ArrowRight size={18} aria-hidden className="relative" />
              </button>
            </div>
          </form>
        )}

        {phase === "result" && answers && (
          <Suspense fallback={<p className="text-(--glass-fg)">{text.loadingResult}</p>}>
            <FitResultCard
              answers={answers}
              openIntakes={openIntakes}
              onRestart={() => {
                setPicks({});
                go("intro", 0);
              }}
            />
          </Suspense>
        )}
      </div>
    </div>
  );
}
