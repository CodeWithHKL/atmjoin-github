import { CircleAlert, CircleCheck, TriangleAlert, type LucideIcon } from "lucide-react";

// Success, error and warning share one set of colours across alerts and toasts. Colour is never the only cue:
// each tone has its own icon, and the message is always written out.
export type Tone = "success" | "error" | "warning";

export const TONE_ICON: Record<Tone, LucideIcon> = {
  success: CircleCheck,
  error: CircleAlert,
  warning: TriangleAlert,
};

// Light alert: tinted background and darker text
export const LIGHT_STYLE: Record<Tone, string> = {
  success: "bg-(--alert-success)/15 text-(--alert-success-text)",
  error: "bg-(--alert-error)/15 text-(--alert-error-text)",
  warning: "bg-(--alert-warning)/20 text-(--alert-warning-text)",
};

// Filled alert: a solid bar on the left of a lightly tinted background
export const FILL_STYLE: Record<Tone, { box: string; bar: string }> = {
  success: {
    box: "bg-(--alert-success)/10 text-(--alert-success-text)",
    bar: "bg-(--alert-success)",
  },
  error: { box: "bg-(--alert-error)/10 text-(--alert-error-text)", bar: "bg-(--alert-error)" },
  warning: {
    box: "bg-(--alert-warning)/15 text-(--alert-warning-text)",
    bar: "bg-(--alert-warning)",
  },
};

export const TOAST_ICON_COLOUR: Record<Tone, string> = {
  success: "text-(--status-open)",
  error: "text-(--alert-error)",
  warning: "text-(--alert-warning)",
};
