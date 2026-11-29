"use client";

import { useState, type ComponentProps } from "react";
import { messages } from "@/lib/messages/en";
import { TextField } from "./TextField";

const text = messages.auth;

type PasswordFieldProps = Omit<ComponentProps<typeof TextField>, "type" | "trailing">;

// The button follows the field: soft glass colours on the login and signup cards, the site's own elsewhere
const BUTTON_TONE = {
  glass: "rounded-r-lg text-(--glass-muted) hover:text-(--glass-fg)",
  default: "text-(--muted) hover:text-(--fg)",
} as const;

// Our own show/hide button, because browsers differ: Edge has one built in, Chrome and Firefox have none. The
// browser's own is hidden in globals.css (via data-reveal) so there is never a second eye.
export function PasswordField(props: PasswordFieldProps) {
  const [shown, setShown] = useState(false);
  return (
    <TextField
      {...props}
      data-reveal=""
      type={shown ? "text" : "password"}
      trailing={
        <button
          type="button"
          onClick={() => setShown((current) => !current)}
          aria-label={shown ? text.hidePassword : text.showPassword}
          aria-pressed={shown}
          className={`auth-reveal absolute bottom-0 right-0 top-1.5 flex w-12 items-center justify-center ${BUTTON_TONE[props.tone ?? "default"]}`}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            width="20"
            height="20"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
            <circle cx="12" cy="12" r="3" />
            {shown && <path d="M4 4l16 16" />}
          </svg>
        </button>
      }
    />
  );
}
