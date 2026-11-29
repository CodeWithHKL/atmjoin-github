"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createRecruiter } from "@/app/actions/admin";
import { PasswordField } from "@/components/auth/PasswordField";
import { TextField, fieldClass } from "@/components/auth/TextField";
import { ActionFeedback, type ActionMessage } from "@/components/feedback/ActionFeedback";
import { Branch } from "@/generated/prisma/enums";
import { PASSWORD_MIN_LENGTH } from "@/lib/config";
import { messages } from "@/lib/messages/en";

const text = messages.admin.recruiters;

const BRANCHES = Object.values(Branch);

export function CreateRecruiterForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [serviceNumber, setServiceNumber] = useState("");
  const [password, setPassword] = useState("");
  const [branch, setBranch] = useState<Branch>("ARMY");
  const [message, setMessage] = useState<ActionMessage | null>(null);
  const [pending, startTransition] = useTransition();

  const submit = () =>
    startTransition(async () => {
      const result = await createRecruiter({
        email,
        fullName,
        serviceNumber,
        temporaryPassword: password,
        branch,
      });
      if (result.ok) {
        // The password is cleared so it does not stay on screen after it has been handed over
        setEmail("");
        setFullName("");
        setServiceNumber("");
        setPassword("");
        setMessage({ ok: true, text: text.created });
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
      className="grid max-w-3xl gap-4 sm:grid-cols-2"
    >
      <TextField
        id="recruiter-name"
        label={text.fullName}
        autoComplete="off"
        maxLength={120}
        value={fullName}
        onChange={(event) => setFullName(event.target.value)}
        required
      />
      <TextField
        id="recruiter-service-number"
        label={text.serviceNumber}
        hint={text.serviceNumberHint}
        autoComplete="off"
        maxLength={24}
        value={serviceNumber}
        onChange={(event) => setServiceNumber(event.target.value)}
        required
      />
      <TextField
        id="recruiter-email"
        type="email"
        label={text.email}
        autoComplete="off"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        required
      />
      <PasswordField
        id="recruiter-password"
        label={text.password}
        hint={text.passwordHint(PASSWORD_MIN_LENGTH)}
        autoComplete="new-password"
        minLength={PASSWORD_MIN_LENGTH}
        value={password}
        onChange={(event) => setPassword(event.target.value)}
        required
      />
      <div>
        <label htmlFor="recruiter-branch" className="block text-sm font-semibold">
          {text.branch}
        </label>
        <select
          id="recruiter-branch"
          value={branch}
          onChange={(event) => setBranch(event.target.value as Branch)}
          className={fieldClass}
        >
          {BRANCHES.map((value) => (
            <option key={value} value={value}>
              {messages.admin.branch[value]}
            </option>
          ))}
        </select>
      </div>
      <div className="flex items-end">
        <button
          type="submit"
          disabled={pending}
          className="nd-btn-wipe nd-btn-solid font-(family-name:--font-rajdhani) disabled:opacity-60 sm:px-8"
        >
          <span>{pending ? text.creating : text.create}</span>
        </button>
      </div>
      <ActionFeedback message={message} onClose={() => setMessage(null)} />
    </form>
  );
}
