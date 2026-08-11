"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { deleteDocument, uploadDocument } from "@/app/actions/document";
import type { DocumentKind } from "@/generated/prisma/enums";
import { messages } from "@/lib/messages/en";

const text = messages.documents;

type ErrorKey = keyof typeof text.errors;

// Upload (or replace) one document of a kind. The server sniffs the real file type and checks size and limits.
export function UploadForm({
  kind,
  hasExisting,
  disabled,
}: {
  kind: DocumentKind;
  hasExisting: boolean;
  disabled: boolean;
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const submit = (formData: FormData) =>
    startTransition(async () => {
      formData.set("kind", kind);
      const result = await uploadDocument(formData);
      if (result.ok) {
        formRef.current?.reset();
        setMessage(text.done);
        router.refresh();
        return;
      }
      setMessage(text.errors[result.error as ErrorKey]);
    });

  const inputId = `file-${kind}`;
  return (
    <form ref={formRef} action={submit} className="mt-3">
      <div className="flex flex-wrap items-center gap-3">
        <label htmlFor={inputId} className="sr-only">
          {`${text.kind[kind]}: ${text.chooseFile}`}
        </label>
        <input
          id={inputId}
          name="file"
          type="file"
          accept="application/pdf,image/jpeg,image/png"
          required
          disabled={disabled || pending}
          className="max-w-full text-sm file:mr-3 file:border file:border-(--line) file:bg-(--bg) file:px-3 file:py-2 file:font-semibold"
        />
        <button
          type="submit"
          disabled={disabled || pending}
          className="nd-btn-wipe font-(family-name:--font-rajdhani) disabled:opacity-60"
        >
          <span>{pending ? text.uploading : hasExisting ? text.replace : text.upload}</span>
        </button>
      </div>
      <p role="status" className="mt-2 min-h-5 text-sm font-semibold">
        {message}
      </p>
    </form>
  );
}

export function RemoveButton({ documentId, disabled }: { documentId: string; disabled: boolean }) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const remove = () => {
    if (!window.confirm(text.confirmRemove)) return;
    startTransition(async () => {
      const result = await deleteDocument(documentId);
      if (result.ok) {
        router.refresh();
        return;
      }
      setMessage(text.errors[result.error as ErrorKey]);
    });
  };

  return (
    <span>
      <button
        type="button"
        onClick={remove}
        disabled={disabled || pending}
        className="nd-sub text-sm font-semibold disabled:opacity-50"
      >
        {text.remove}
      </button>
      {message && (
        <span role="status" className="ml-3 text-sm font-semibold text-(--danger)">
          {message}
        </span>
      )}
    </span>
  );
}
