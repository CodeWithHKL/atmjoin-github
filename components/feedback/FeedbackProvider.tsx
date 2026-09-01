"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { ConfirmDialog, type ConfirmOptions } from "./ConfirmDialog";
import { Toast } from "./Toast";
import type { Tone } from "./tones";

export interface NotifyOptions {
  tone: Tone;
  title: string;
  description?: string;
}

interface Feedback {
  /** Asks a question in a modal and resolves true only when the user confirms. */
  confirm: (options: ConfirmOptions) => Promise<boolean>;
  /** Shows a toast that goes away by itself. */
  notify: (options: NotifyOptions) => void;
}

const FeedbackContext = createContext<Feedback | null>(null);

// Errors stay a little longer, since they are the ones people need to read
const TOAST_MS: Record<Tone, number> = { success: 6000, warning: 8000, error: 10000 };

interface ToastItem extends NotifyOptions {
  id: number;
}

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const [question, setQuestion] = useState<ConfirmOptions | null>(null);
  const resolver = useRef<((confirmed: boolean) => void) | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(1);
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>());

  const confirm = useCallback((options: ConfirmOptions) => {
    // A second question while one is open cancels the first
    resolver.current?.(false);
    return new Promise<boolean>((resolve) => {
      resolver.current = resolve;
      setQuestion(options);
    });
  }, []);

  const answer = useCallback((confirmed: boolean) => {
    resolver.current?.(confirmed);
    resolver.current = null;
    setQuestion(null);
  }, []);

  const dismiss = useCallback((id: number) => {
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const notify = useCallback(
    (options: NotifyOptions) => {
      const id = nextId.current++;
      setToasts((current) => [...current.slice(-3), { ...options, id }]);
      timers.current.set(
        id,
        setTimeout(() => dismiss(id), TOAST_MS[options.tone]),
      );
    },
    [dismiss],
  );

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach((timer) => clearTimeout(timer));
  }, []);

  const value = useMemo(() => ({ confirm, notify }), [confirm, notify]);

  return (
    <FeedbackContext.Provider value={value}>
      {children}
      <ConfirmDialog options={question} onResolve={answer} />
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex flex-col items-center gap-2 px-4 sm:items-end sm:px-6"
      >
        {toasts.map((toast) => (
          <Toast
            key={toast.id}
            tone={toast.tone}
            title={toast.title}
            description={toast.description}
            onClose={() => dismiss(toast.id)}
          />
        ))}
      </div>
    </FeedbackContext.Provider>
  );
}

export function useFeedback(): Feedback {
  const context = useContext(FeedbackContext);
  if (!context) throw new Error("useFeedback must be used inside FeedbackProvider");
  return context;
}
