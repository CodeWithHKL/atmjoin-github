import { BRANCHES } from "@/components/branches/data";
import type { Branch, Track } from "@/generated/prisma/enums";
import { intakeTiming } from "@/lib/intake-timing";
import { messages } from "@/lib/messages/en";
import type { PublicIntakeCard } from "@/lib/queries/intakes";

export type Status = "open" | "soon" | "closed";

export interface Intake {
  // The system-generated intake code; identifies the intake in links
  slug: string;
  title: string;
  branch: string;
  branchSlug: "army" | "navy" | "air-force";
  // Branch emblem (real pixel size keeps the aspect ratio)
  logo: { src: string; width: number; height: number };
  branchColor: string;
  // Text colour on the branch colour when the button fills
  onBranch: string;
  track: string;
  // Lower-case track id used in filters and links
  trackId: "officer" | "enlistment" | "specialist";
  // Stored as one free-text location: the part before the first comma is the base, the rest is the area
  base: string;
  area: string;
  dates: string;
  timeLabel: string;
  status: Status;
  // The signed-in applicant has a live application to this intake
  applied: boolean;
}

const BRANCH_SLUG = {
  ARMY: "army",
  NAVY: "navy",
  AIR_FORCE: "air-force",
} as const satisfies Record<Branch, Intake["branchSlug"]>;

const TRACK_VIEW = {
  OFFICER: { id: "officer", label: "Officer" },
  ENLISTMENT: { id: "enlistment", label: "Enlistment" },
  SPECIALIST: { id: "specialist", label: "Specialist" },
} as const satisfies Record<Track, { id: Intake["trackId"]; label: string }>;

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// "2026-10-10" -> "10 Oct 2026", read from the string so the viewer's time zone never shifts the day
export const formatDate = (value: string): string => {
  const [year, month, day] = value.split("-").map(Number);
  return `${day} ${MONTHS[month - 1]} ${year}`;
};

// "2026-10-10T09:30" -> "10 Oct 2026, 09:30" (24-hour, Malaysia time)
export const formatDateTime = (value: string): string => `${formatDate(value.slice(0, 10))}, ${value.slice(11, 16)}`;

// The branch's own content (name, emblem, colour) for a branch stored as an enum value
export function branchContent(branch: Branch): (typeof BRANCHES)[number] {
  const found = BRANCHES.find((b) => b.slug === BRANCH_SLUG[branch]);
  if (!found) throw new Error(`No branch content for ${branch}`);
  return found;
}

export function toIntake(card: PublicIntakeCard, now: string, applied = false): Intake {
  const branch = BRANCHES.find((b) => b.slug === BRANCH_SLUG[card.branch]);
  if (!branch) throw new Error(`No branch content for ${card.branch}`);
  const track = TRACK_VIEW[card.track];
  const [base, ...area] = card.location.split(",").map((part) => part.trim());
  return {
    slug: card.code,
    title: card.title,
    branch: `${branch.name} (${branch.abbr})`,
    branchSlug: branch.slug,
    logo: branch.logo,
    branchColor: branch.accent,
    onBranch: branch.onAccent,
    track: track.label,
    trackId: track.id,
    base,
    area: area.join(", "),
    dates: `${formatDateTime(card.opensAt)} – ${formatDateTime(card.closesAt)}`,
    timeLabel: messages.intakeTiming(intakeTiming(card.opensAt, card.closesAt, now)),
    status:
      card.visibility === "OPEN" ? "open" : card.visibility === "UPCOMING" ? "soon" : "closed",
    applied,
  };
}

// Filter values from the URL map onto the Prisma enums
export const BRANCH_FROM_SLUG: Record<Intake["branchSlug"], Branch> = {
  army: "ARMY",
  navy: "NAVY",
  "air-force": "AIR_FORCE",
};

export const TRACK_FROM_ID: Record<Intake["trackId"], Track> = {
  officer: "OFFICER",
  enlistment: "ENLISTMENT",
  specialist: "SPECIALIST",
};
