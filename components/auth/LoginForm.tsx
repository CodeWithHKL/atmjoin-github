"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { logIn } from "@/app/actions/auth";
import { ActionFeedback } from "@/components/feedback/ActionFeedback";
import { messages } from "@/lib/messages/en";
import { TextField } from "./TextField";

const text = messages.auth;

export function LoginForm() {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const submit = (formData: FormData) =>
    startTransition(async () => {
      // On success the action redirects, so a result only ever means a failure
      const result = await logIn(formData);
      setError(text.errors[result.error]);
    });

  return (
    <form action={submit} className="space-y-5">
      <TextField
        id="email"
        name="email"
        type="email"
        label={text.email}
        autoComplete="email"
        required
      />
      <TextField
        id="password"
        name="password"
        type="password"
        label={text.password}
        autoComplete="current-password"
        required
      />
      <ActionFeedback
        message={error ? { ok: false, text: error } : null}
        onClose={() => setError(null)}
      />
      <button
        type="submit"
        disabled={pending}
        className="nd-btn-wipe nd-btn-solid w-full font-(family-name:--font-rajdhani) disabled:opacity-60"
      >
        <span>{pending ? text.working : text.loginButton}</span>
      </button>
      <p className="text-sm text-(--muted)">
        {text.noAccount}{" "}
        <Link href="/signup" className="nd-sub font-semibold text-(--fg)">
          {text.signupButton}
        </Link>
      </p>
    </form>
  );
}
