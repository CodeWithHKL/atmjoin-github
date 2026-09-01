"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { setApplicationCap } from "@/app/actions/admin";
import { TextField } from "@/components/auth/TextField";
import { ActionFeedback } from "@/components/feedback/ActionFeedback";
import { messages } from "@/lib/messages/en";
import { APPLICATION_CAP_RANGE } from "@/lib/settings";

const text = messages.admin.settings;

export function CapForm({ initial }: { initial: number }) {
  const router = useRouter();
  const [value, setValue] = useState(String(initial));
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const save = () =>
    startTransition(async () => {
      const result = await setApplicationCap({
        cap: value.trim() === "" ? Number.NaN : Number(value),
      });
      if (result.ok) {
        setMessage({ ok: true, text: text.saved });
        router.refresh();
        return;
      }
      setMessage({ ok: false, text: text.errors[result.error] ?? text.errors.invalid });
    });

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
      className="flex flex-wrap items-end gap-4"
    >
      <div className="w-40">
        <TextField
          id="application-cap"
          type="number"
          min={APPLICATION_CAP_RANGE.min}
          max={APPLICATION_CAP_RANGE.max}
          label={text.cap}
          value={value}
          onChange={(event) => setValue(event.target.value)}
        />
      </div>
      <button
        type="submit"
        disabled={pending}
        className="nd-btn-wipe nd-btn-solid font-(family-name:--font-rajdhani) disabled:opacity-60 sm:px-8"
      >
        <span>{pending ? text.saving : text.save}</span>
      </button>
      <ActionFeedback message={message} onClose={() => setMessage(null)} />
    </form>
  );
}
