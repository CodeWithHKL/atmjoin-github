"use client";

import Link from "next/link";
import { useState, useTransition, type FormEvent } from "react";
import { logIn } from "@/app/actions/auth";
import { ActionFeedback } from "@/components/feedback/ActionFeedback";
import { messages } from "@/lib/messages/en";
import { PasswordField } from "./PasswordField";
import { TextField } from "./TextField";

const text = messages.auth;

export function LoginForm() {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // A handler instead of a form action, so a wrong password does not empty the email field
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(async () => {
      // On success the action redirects, so a result only ever means a failure
      const result = await logIn(formData);
      setError(text.errors[result.error]);
    });
  };

  return (
    <form onSubmit={submit} className="space-y-5">
      <TextField
        id="email"
        name="email"
        type="email"
        label={text.email}
        tone="glass"
        autoComplete="email"
        required
      />
      <PasswordField
        id="password"
        name="password"
        label={text.password}
        tone="glass"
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
      <p className="text-sm text-(--glass-muted)">
        {text.noAccount}{" "}
        <Link href="/signup" className="nd-sub font-semibold text-(--glass-fg)">
          {text.signupButton}
        </Link>
      </p>
    </form>
  );
}
