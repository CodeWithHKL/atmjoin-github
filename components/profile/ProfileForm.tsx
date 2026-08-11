"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { saveApplicantProfile } from "@/app/actions/profile";
import { TextField, fieldClass } from "@/components/auth/TextField";
import { messages } from "@/lib/messages/en";
import type { MyProfile } from "@/lib/queries/profile";

const text = messages.profile;

type FieldName = keyof typeof text.fieldErrors;

const EDUCATION_OPTIONS = ["SPM", "DIPLOMA", "DEGREE"] as const;
const GENDER_OPTIONS = ["MALE", "FEMALE"] as const;

// Empty optional inputs are sent as null, which is what the schema expects
const orNull = (value: FormDataEntryValue | null): string | null => {
  const trimmed = typeof value === "string" ? value.trim() : "";
  return trimmed === "" ? null : trimmed;
};

export function ProfileForm({ profile }: { profile: MyProfile | null }) {
  const [education, setEducation] = useState<string>(profile?.education ?? "");
  const [failed, setFailed] = useState<string[]>([]);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const errorFor = (name: FieldName) =>
    failed.includes(name) ? text.fieldErrors[name] : undefined;

  const submit = (formData: FormData) =>
    startTransition(async () => {
      const cgpa = orNull(formData.get("cgpa"));
      const result = await saveApplicantProfile({
        fullName: formData.get("fullName"),
        icNumber: formData.get("icNumber"),
        dateOfBirth: formData.get("dateOfBirth"),
        gender: formData.get("gender"),
        citizenMalaysian: formData.get("citizenMalaysian") === "on",
        education: formData.get("education"),
        // Only a degree uses a CGPA, so a stale value from another level is dropped
        cgpa: education === "DEGREE" && cgpa !== null ? Number(cgpa) : null,
        phone: orNull(formData.get("phone")),
        address: orNull(formData.get("address")),
      });
      if (result.ok) {
        setFailed([]);
        setMessage({ ok: true, text: text.saved });
        return;
      }
      setFailed(
        result.error === "invalid"
          ? result.fields
          : result.error === "ic_taken"
            ? ["icNumber"]
            : [],
      );
      setMessage({ ok: false, text: text.errors[result.error] });
    });

  return (
    <form action={submit} className="space-y-5">
      <TextField
        id="fullName"
        name="fullName"
        label={text.fullName}
        autoComplete="name"
        defaultValue={profile?.fullName}
        error={errorFor("fullName")}
        required
      />
      <TextField
        id="icNumber"
        name="icNumber"
        label={text.icNumber}
        hint={text.icHint}
        inputMode="numeric"
        autoComplete="off"
        defaultValue={profile?.icNumber}
        error={errorFor("icNumber")}
        required
      />
      <TextField
        id="dateOfBirth"
        name="dateOfBirth"
        type="date"
        label={text.dateOfBirth}
        autoComplete="bday"
        defaultValue={profile?.dateOfBirth}
        error={errorFor("dateOfBirth")}
        required
      />

      <div>
        <label htmlFor="gender" className="block text-sm font-semibold">
          {text.gender}
        </label>
        <select
          id="gender"
          name="gender"
          defaultValue={profile?.gender ?? ""}
          aria-invalid={failed.includes("gender") || undefined}
          className={fieldClass}
          required
        >
          <option value="" disabled>
            -
          </option>
          {GENDER_OPTIONS.map((value) => (
            <option key={value} value={value}>
              {messages.gender[value]}
            </option>
          ))}
        </select>
        {errorFor("gender") && (
          <p className="mt-1 text-sm font-semibold text-(--danger)">{errorFor("gender")}</p>
        )}
      </div>

      <label className="flex items-center gap-3 text-base font-semibold">
        <input
          type="checkbox"
          name="citizenMalaysian"
          defaultChecked={profile?.citizenMalaysian ?? true}
          className="h-5 w-5 accent-(--accent)"
        />
        {text.citizen}
      </label>

      <div>
        <label htmlFor="education" className="block text-sm font-semibold">
          {text.education}
        </label>
        <select
          id="education"
          name="education"
          value={education}
          onChange={(event) => setEducation(event.target.value)}
          aria-invalid={failed.includes("education") || undefined}
          className={fieldClass}
          required
        >
          <option value="" disabled>
            -
          </option>
          {EDUCATION_OPTIONS.map((value) => (
            <option key={value} value={value}>
              {messages.education[value]}
            </option>
          ))}
        </select>
        {errorFor("education") && (
          <p className="mt-1 text-sm font-semibold text-(--danger)">{errorFor("education")}</p>
        )}
      </div>

      {education === "DEGREE" && (
        <TextField
          id="cgpa"
          name="cgpa"
          type="number"
          step="0.01"
          min="0"
          max="4"
          label={text.cgpa}
          hint={text.cgpaHint}
          defaultValue={profile?.cgpa ?? undefined}
          error={errorFor("cgpa")}
          required
        />
      )}

      <TextField
        id="phone"
        name="phone"
        type="tel"
        label={`${text.phone} ${text.optional}`}
        autoComplete="tel"
        defaultValue={profile?.phone ?? undefined}
        error={errorFor("phone")}
      />

      <div>
        <label htmlFor="address" className="block text-sm font-semibold">
          {`${text.address} ${text.optional}`}
        </label>
        <textarea
          id="address"
          name="address"
          rows={3}
          autoComplete="street-address"
          defaultValue={profile?.address ?? undefined}
          aria-invalid={failed.includes("address") || undefined}
          className={fieldClass}
        />
        {errorFor("address") && (
          <p className="mt-1 text-sm font-semibold text-(--danger)">{errorFor("address")}</p>
        )}
      </div>

      <div role="status" className="min-h-6 text-sm font-semibold">
        {message && (
          <p className={message.ok ? "" : "text-(--danger)"}>
            {message.text}{" "}
            {message.ok && (
              <>
                {text.nextApply}{" "}
                <Link href="/careers/intakes" className="nd-sub">
                  {text.browseIntakes}
                </Link>
              </>
            )}
          </p>
        )}
      </div>

      <button
        type="submit"
        disabled={pending}
        className="nd-btn-wipe nd-btn-solid w-full font-(family-name:--font-rajdhani) disabled:opacity-60 sm:w-auto sm:px-10"
      >
        <span>{pending ? text.saving : text.save}</span>
      </button>
    </form>
  );
}
