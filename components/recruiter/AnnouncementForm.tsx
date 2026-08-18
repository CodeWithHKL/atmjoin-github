"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { postAnnouncement } from "@/app/actions/announcement";
import { TextField, fieldClass } from "@/components/auth/TextField";
import { messages } from "@/lib/messages/en";

const text = messages.recruiter.announcements;

export function AnnouncementForm({ intakeId, disabled }: { intakeId: string; disabled: boolean }) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const submit = () =>
    startTransition(async () => {
      const result = await postAnnouncement({ intakeId, title, body });
      if (result.ok) {
        setTitle("");
        setBody("");
        setMessage({ ok: true, text: text.posted(result.notified) });
        router.refresh();
        return;
      }
      setMessage({ ok: false, text: text.errors[result.error] ?? text.errors.invalid });
    });

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      className="max-w-2xl space-y-4"
    >
      <TextField
        id="announcement-title"
        label={text.titleLabel}
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        maxLength={120}
        disabled={disabled}
        required
      />
      <div>
        <label htmlFor="announcement-body" className="block text-sm font-semibold">
          {text.bodyLabel}
        </label>
        <textarea
          id="announcement-body"
          rows={5}
          value={body}
          onChange={(event) => setBody(event.target.value)}
          maxLength={2000}
          disabled={disabled}
          required
          className={fieldClass}
        />
      </div>
      <button
        type="submit"
        disabled={disabled || pending}
        className="nd-btn-wipe nd-btn-solid font-(family-name:--font-rajdhani) disabled:opacity-50 sm:px-8"
      >
        <span>{pending ? text.posting : text.post}</span>
      </button>
      <p
        role="status"
        className={`min-h-5 text-sm font-semibold ${message?.ok === false ? "text-(--danger)" : ""}`}
      >
        {message?.text}
      </p>
    </form>
  );
}
