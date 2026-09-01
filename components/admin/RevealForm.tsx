"use client";

import { useState, useTransition } from "react";
import { revealByCode, type RevealByCodeResult } from "@/app/actions/reveal";
import { TextField, fieldClass } from "@/components/auth/TextField";
import { ActionFeedback } from "@/components/feedback/ActionFeedback";
import { messages } from "@/lib/messages/en";

const text = messages.admin.reveal;

type Revealed = Extract<RevealByCodeResult, { ok: true }>;

function Line({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-wrap justify-between gap-4 border-b border-(--line) py-2">
      <dt className="text-(--muted)">{label}</dt>
      <dd className="font-semibold">{value}</dd>
    </div>
  );
}

export function RevealForm() {
  const [code, setCode] = useState("");
  const [kind, setKind] = useState<"IC" | "MEDICAL">("IC");
  const [reason, setReason] = useState("");
  const [revealed, setRevealed] = useState<Revealed | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const submit = () =>
    startTransition(async () => {
      setError(null);
      const result = await revealByCode({ code, kind, reason });
      if (result.ok) {
        // The revealed value lives only in this component's state; hiding it, or leaving the page, discards it
        setRevealed(result);
        setReason("");
        return;
      }
      setRevealed(null);
      setError(text.errors[result.error] ?? text.errors.invalid);
    });

  return (
    <div className="max-w-2xl">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
        className="space-y-5"
      >
        <TextField
          id="reveal-code"
          label={text.code}
          hint={text.codeHint}
          autoComplete="off"
          value={code}
          onChange={(event) => setCode(event.target.value)}
          required
        />
        <div>
          <label htmlFor="reveal-kind" className="block text-sm font-semibold">
            {text.kind}
          </label>
          <select
            id="reveal-kind"
            value={kind}
            onChange={(event) => setKind(event.target.value as "IC" | "MEDICAL")}
            className={fieldClass}
          >
            <option value="IC">{text.ic}</option>
            <option value="MEDICAL">{text.medical}</option>
          </select>
        </div>
        <TextField
          id="reveal-reason"
          label={text.reason}
          hint={text.reasonHint}
          autoComplete="off"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          maxLength={300}
          required
        />
        <ActionFeedback
          message={error ? { ok: false, text: error } : null}
          onClose={() => setError(null)}
        />
        <button
          type="submit"
          disabled={pending}
          className="nd-btn-wipe nd-btn-solid font-(family-name:--font-rajdhani) disabled:opacity-60 sm:px-8"
        >
          <span>{pending ? text.revealing : text.reveal}</span>
        </button>
      </form>

      {revealed && (
        <section aria-label={text.result} className="mt-10 border border-(--accent) p-6">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-(family-name:--font-rajdhani) text-2xl font-bold uppercase tracking-tight">
              {text.result}
            </h2>
            <button
              type="button"
              onClick={() => setRevealed(null)}
              className="nd-sub text-sm font-semibold"
            >
              {text.clear}
            </button>
          </div>
          <dl className="mt-3">
            {revealed.kind === "IC" ? (
              <Line label={text.icLabel} value={revealed.icNumber} />
            ) : (
              <>
                <Line label={text.outcome} value={revealed.outcome} />
                <Line
                  label={text.height}
                  value={revealed.heightCm === null ? text.none : String(revealed.heightCm)}
                />
                <Line
                  label={text.weight}
                  value={revealed.weightKg === null ? text.none : String(revealed.weightKg)}
                />
                <Line
                  label={text.fit}
                  value={
                    revealed.fitForService === null
                      ? text.none
                      : revealed.fitForService
                        ? text.yes
                        : text.no
                  }
                />
                <Line label={text.note} value={revealed.doctorNote ?? text.none} />
              </>
            )}
          </dl>
        </section>
      )}
    </div>
  );
}
