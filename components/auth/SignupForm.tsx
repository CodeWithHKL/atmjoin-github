"use client";

import Link from "next/link";
import { useState, useTransition, type FormEvent } from "react";
import { logInAfterSignup } from "@/app/actions/auth";
import { signUpApplicant } from "@/app/actions/applicant-signup";
import { ActionFeedback } from "@/components/feedback/ActionFeedback";
import { PASSWORD_MIN_LENGTH } from "@/lib/config";
import { messages } from "@/lib/messages/en";
import { PasswordField } from "./PasswordField";
import { PasswordStrength } from "./PasswordStrength";
import { TextField } from "./TextField";

const text = messages.auth;

export function SignupForm() {
  const [error, setError] = useState<string | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  // Only for the strength meter: the inputs themselves stay uncontrolled and are read from the form on submit
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, startTransition] = useTransition();

  // A handler instead of a form action: React empties every field after an action finishes, which would wipe the
  // email and password the person just typed whenever the form is sent back with a mistake
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    startTransition(async () => {
      setError(null);
      // Quick feedback in the form; the server checks the same thing again
      if (formData.get("password") !== formData.get("confirmPassword")) {
        setConfirmError(text.errors.passwordMismatch);
        return;
      }
      setConfirmError(null);

      const created = await signUpApplicant(formData);
      if (!created.ok) {
        if (created.error === "mismatch") setConfirmError(text.errors.passwordMismatch);
        else setError(created.error === "email_taken" ? text.errors.emailTaken : text.errors.signupInvalid);
        return;
      }
      // On success the action redirects to the profile
      const result = await logInAfterSignup(formData);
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
        onChange={(event) => setEmail(event.target.value)}
        required
      />
      <PasswordField
        id="password"
        name="password"
        label={text.password}
        tone="glass"
        hint={text.passwordHint(PASSWORD_MIN_LENGTH)}
        autoComplete="new-password"
        minLength={PASSWORD_MIN_LENGTH}
        onChange={(event) => setPassword(event.target.value)}
        required
      />
      <PasswordStrength password={password} email={email} />
      <PasswordField
        id="confirmPassword"
        name="confirmPassword"
        label={text.confirmPassword}
        tone="glass"
        autoComplete="new-password"
        minLength={PASSWORD_MIN_LENGTH}
        error={confirmError ?? undefined}
        onChange={() => setConfirmError(null)}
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
      <p className="text-sm text-(--glass-muted)">
        {text.haveAccount}{" "}
        <Link href="/login" className="nd-sub font-semibold text-(--glass-fg)">
          {text.loginButton}
        </Link>
      </p>
    </form>
  );
}
