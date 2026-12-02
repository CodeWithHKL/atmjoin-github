import { z } from "zod";
import { Stage } from "@/generated/prisma/enums";
import { TIME_ZONE } from "@/lib/config";
import { messages } from "@/lib/messages/en";

const text = messages.notifications.text;

const stageParams = z.object({ stage: z.enum(Stage) });
const intakeParams = z.object({ intakeTitle: z.string().max(200) });

/** Notification text from its stored kind and params. An unknown kind or odd params still reads sensibly. */
export function describeNotification(kind: string, params: unknown): string {
  const stage = stageParams.safeParse(params);
  const stageName = stage.success ? messages.stage[stage.data.stage] : "";
  switch (kind) {
    case "stage.passed":
      return text["stage.passed"](stageName);
    case "stage.rejected":
      return text["stage.rejected"](stageName);
    case "schedule.set":
      return text["schedule.set"](stageName);
    case "intake.cancelled": {
      const intake = intakeParams.safeParse(params);
      return text["intake.cancelled"](intake.success ? intake.data.intakeTitle : "");
    }
    case "selection.selected":
    case "selection.waitlisted":
    case "selection.rejected":
    case "selection.promoted":
    case "announcement.posted":
      return text[kind]();
    default:
      return messages.notifications.unknown;
  }
}

// Malaysia calendar date and time, so what applicants read matches the rest of the portal
export function formatWhen(value: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: TIME_ZONE,
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(value);
}
