"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { deleteDocument, uploadDocument } from "@/app/actions/document";
import { ActionFeedback, type ActionMessage } from "@/components/feedback/ActionFeedback";
import { questionOptions } from "@/components/feedback/ask";
import { useFeedback } from "@/components/feedback/FeedbackProvider";
import type { DocumentKind } from "@/generated/prisma/enums";
import { messages } from "@/lib/messages/en";

const text = messages.documents;

type ErrorKey = keyof typeof text.errors;

// Upload (or replace) one document of a kind. The server sniffs the real file type and checks size and limits.
export function UploadForm({
  kind,
  hasExisting,
  uploadLabel = text.upload,
}: {
  kind: DocumentKind;
  hasExisting: boolean;
  /** Button label for kinds that accept several files. */
  uploadLabel?: string;
}) {
  const router = useRouter();
  const { notify } = useFeedback();
  const formRef = useRef<HTMLFormElement>(null);
  const [message, setMessage] = useState<ActionMessage | null>(null);
  const [pending, startTransition] = useTransition();

  const submit = (formData: FormData) =>
    startTransition(async () => {
      formData.set("kind", kind);
      const result = await uploadDocument(formData);
      if (result.ok) {
        formRef.current?.reset();
        setMessage(null);
        notify({ tone: "success", title: text.uploadDone(text.kind[kind]) });
        router.refresh();
        return;
      }
      setMessage({ ok: false, text: text.errors[result.error as ErrorKey] });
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
          disabled={pending}
          className="max-w-full text-sm file:mr-3 file:border file:border-(--line) file:bg-(--bg) file:px-3 file:py-2 file:font-semibold"
        />
        <button
          type="submit"
          disabled={pending}
          className="nd-btn-wipe font-(family-name:--font-rajdhani) disabled:opacity-60"
        >
          <span>{pending ? text.uploading : hasExisting ? text.replace : uploadLabel}</span>
        </button>
      </div>
      <ActionFeedback message={message} onClose={() => setMessage(null)} />
    </form>
  );
}

export function RemoveButton({ documentId }: { documentId: string }) {
  const router = useRouter();
  const { confirm, notify } = useFeedback();
  const [pending, startTransition] = useTransition();

  const remove = async () => {
    const confirmed = await confirm(
      questionOptions(text.confirmRemove, {
        confirmLabel: text.remove,
        tone: "danger",
        icon: "trash",
      }),
    );
    if (!confirmed) return;
    startTransition(async () => {
      const result = await deleteDocument(documentId);
      if (result.ok) {
        notify({ tone: "success", title: text.removed });
        router.refresh();
        return;
      }
      notify({ tone: "error", title: text.errors[result.error as ErrorKey] });
    });
  };

  return (
    <button
      type="button"
      onClick={remove}
      disabled={pending}
      className="nd-sub text-sm font-semibold disabled:opacity-50"
    >
      {text.remove}
    </button>
  );
}
