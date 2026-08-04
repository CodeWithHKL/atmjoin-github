import {
  CircleHelp,
  ClipboardList,
  Compass,
  FileCheck,
  ListChecks,
  Mail,
  MailCheck,
  ShieldCheck,
  Layers,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

// Navigation-only wording: no deadlines, document lists, fees or outcomes. Replace with approved ATM copy.
export interface JourneyStep {
  title: string;
  text: string;
  href: string;
  icon: LucideIcon;
}

export const JOURNEY: JourneyStep[] = [
  {
    title: "Find your fit",
    text: "See which service and track suit you.",
    href: "/find-your-fit",
    icon: Compass,
  },
  {
    title: "Check you qualify",
    text: "Read the requirements for your track.",
    href: "/eligibility",
    icon: ShieldCheck,
  },
  {
    title: "Choose an intake",
    text: "Pick an open recruitment drive.",
    href: "/careers/intakes",
    icon: ClipboardList,
  },
  {
    title: "Apply",
    text: "Fill in your application and upload documents.",
    href: "/guide/how-to-apply",
    icon: FileCheck,
  },
  {
    title: "Selection",
    text: "Go through the five stages.",
    href: "/guide/five-stages",
    icon: Layers,
  },
  {
    title: "Offer or waitlist",
    text: "Find out the result and what happens next.",
    href: "/guide/offers-and-waitlist",
    icon: MailCheck,
  },
];

export interface GuideDoor {
  title: string;
  text: string;
  href: string;
  icon: LucideIcon;
}

// The five Guide pages, in menu order
export const GUIDE_DOORS: GuideDoor[] = [
  {
    title: "How to apply",
    text: "Step by step, from account to submission.",
    href: "/guide/how-to-apply",
    icon: ListChecks,
  },
  {
    title: "The five stages",
    text: "What happens after you apply.",
    href: "/guide/five-stages",
    icon: Layers,
  },
  {
    title: "Offers and waitlist",
    text: "What an offer or a waitlist place means.",
    href: "/guide/offers-and-waitlist",
    icon: MailCheck,
  },
  { title: "FAQ", text: "Answers to common questions.", href: "/guide/faq", icon: CircleHelp },
  { title: "Contact", text: "Reach the right team for help.", href: "/guide/contact", icon: Mail },
];
