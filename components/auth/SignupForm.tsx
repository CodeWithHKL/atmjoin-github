"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { logIn } from "@/app/actions/auth";
import { signUpApplicant } from "@/app/actions/applicant-signup";
import { ActionFeedback } from "@/components/feedback/ActionFeedback";
import { PASSWORD_MIN_LENGTH } from "@/lib/config";
import { messages } from "@/lib/messages/en";
import { TextField } from "./TextField";

const text = messages.auth;

export function SignupForm() {
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const submit = (formData: FormData) =>
    startTransition(async () => {
      const created = await signUpApplicant(formData);
      if (!created.ok) {
        setError(
          created.error === "email_taken" ? text.errors.emailTaken : text.errors.signupInvalid,
        );
        return;
      }
      // Signed in straight away; the action redirects on success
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
        hint={text.passwordHint(PASSWORD_MIN_LENGTH)}
        autoComplete="new-password"
        minLength={PASSWORD_MIN_LENGTH}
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
        <span>{pending ? text.working : text.signupButton}</span>
      </button>
      <p className="text-sm text-(--muted)">
        {text.haveAccount}{" "}
        <Link href="/login" className="nd-sub font-semibold text-(--fg)">
          {text.loginButton}
        </Link>
      </p>
    </form>
  );
}
