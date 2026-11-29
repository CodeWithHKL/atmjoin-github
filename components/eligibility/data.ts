import {
  BadgeCheck,
  FileText,
  GraduationCap,
  HeartPulse,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

// Placeholder wording with no real thresholds: the exact rules come from ATM and live on the detail pages.
export interface Basic {
  id: string;
  title: string;
  text: string;
  icon: LucideIcon;
}

export const BASICS: Basic[] = [
  {
    id: "citizen",
    title: "Malaysian citizen",
    text: "Open to citizens who meet the service's rules.",
    icon: BadgeCheck,
  },
  {
    id: "age",
    title: "Age range",
    text: "Each track and intake sets a minimum and maximum age.",
    icon: UserRound,
  },
  {
    id: "education",
    title: "Education",
    text: "The qualification you need depends on your track.",
    icon: GraduationCap,
  },
  {
    id: "health",
    title: "Medical and physical",
    text: "You pass a fitness test and a medical check.",
    icon: HeartPulse,
  },
  {
    id: "character",
    title: "Good character",
    text: "A background and security check may be part of selection (to be confirmed by ATM).",
    icon: ShieldCheck,
  },
  {
    id: "documents",
    title: "Documents",
    text: "Keep your identity and education documents ready.",
    icon: FileText,
  },
];

// The first three are needed before applying to any intake; the rest only when an intake asks for them.
export const DOCUMENTS: string[] = [
  "A copy of your identity card (MyKad)",
  "Your highest academic certificate (for example your degree if you also hold a diploma)",
  "A recent passport-size photograph",
  "If the intake asks: SPM certificate, transcript, MUET result, driving licence, professional certificate or birth certificate",
];

// The five Eligibility pages, in menu order (used by the side navigation)
export const ELIGIBILITY_PAGES: { label: string; href: string }[] = [
  { label: "General requirements", href: "/eligibility/general" },
  { label: "Officer", href: "/eligibility/officer" },
  { label: "Enlistment", href: "/eligibility/enlistment" },
  { label: "Specialist", href: "/eligibility/specialist" },
  { label: "Medical and Physical", href: "/eligibility/medical-and-physical" },
];

// Qualitative wording only. Anything that needs a real figure is marked tbc and shown as "To be confirmed by ATM".
export interface Requirement {
  label: string;
  text: string;
  // Link to the page that holds the detail
  more?: { label: string; href: string };
  tbc?: boolean;
}

export interface RequirementGroupData {
  id: string;
  title: string;
  items: Requirement[];
}

export const REQUIREMENT_GROUPS: RequirementGroupData[] = [
  {
    id: "citizenship-age",
    title: "Citizenship and age",
    items: [
      { label: "Malaysian citizen", text: "You must be a citizen of Malaysia." },
      {
        label: "Age",
        text: "You are within the age range set for the intake you apply to.",
        tbc: true,
      },
      { label: "Identity card", text: "You hold a valid MyKad." },
    ],
  },
  {
    id: "education",
    title: "Education",
    items: [
      {
        label: "Qualification for your track",
        text: "The level you need depends on the track: degree, SPM or diploma, or a professional qualification.",
        more: { label: "See your track's requirements", href: "/eligibility" },
      },
      {
        label: "Language",
        text: "You meet the language requirement for the track and intake.",
        tbc: true,
      },
    ],
  },
  {
    id: "health-fitness",
    title: "Health and fitness",
    items: [
      { label: "Medical examination", text: "You pass the medical examination for your track." },
      { label: "Fitness test", text: "You pass the fitness test for your track." },
      {
        label: "Details",
        text: "Standards differ between tracks and services.",
        more: { label: "Medical and Physical", href: "/eligibility/medical-and-physical" },
      },
    ],
  },
  {
    id: "character-security",
    title: "Character and security",
    items: [
      {
        label: "Background check",
        text: "You clear any background and security check ATM carries out. It is not one of the portal's five stages.",
        tbc: true,
      },
      {
        label: "Conduct",
        text: "You have no record that disqualifies you from service.",
        tbc: true,
      },
      { label: "Honest application", text: "Everything you submit is true and complete." },
    ],
  },
  {
    id: "commitment",
    title: "Commitment and conditions",
    items: [
      { label: "Posting", text: "You are willing to serve where you are posted." },
      {
        label: "Service agreement",
        text: "You accept the terms of service for your track.",
        tbc: true,
      },
    ],
  },
];
