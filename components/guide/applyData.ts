import { ClipboardList, FileText, ShieldCheck } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { RequirementGroupData } from "../eligibility/data";

// Explains a process ATM defines, so nothing binding is stated: no account rules, file types or sizes, deadlines,
// application limits or edit rules. Anything of that kind is marked tbc ("To be confirmed by ATM"). Placeholder wording.
export interface BeforeItem {
  title: string;
  text: string;
  href: string;
  icon: LucideIcon;
}

export const BEFORE_YOU_START: BeforeItem[] = [
  {
    title: "Check you qualify",
    text: "Read the general and track requirements.",
    href: "/eligibility",
    icon: ShieldCheck,
  },
  {
    title: "Pick an intake",
    text: "Choose the service, track and intake you want.",
    href: "/careers/intakes",
    icon: ClipboardList,
  },
  {
    title: "Get your documents ready",
    text: "Have your documents to hand before you begin.",
    href: "#documents",
    icon: FileText,
  },
];

export interface ApplyStep {
  title: string;
  text: string;
  link?: { label: string; href: string };
  tbc?: boolean;
}

export const APPLY_STEPS: ApplyStep[] = [
  {
    title: "Choose an intake",
    text: "Browse the open intakes and open the one you want to apply for.",
    link: { label: "View open intakes", href: "/careers/intakes" },
  },
  {
    title: "Sign in or create an account",
    text: "Whether you need an account, and how it works, is explained here once confirmed.",
    tbc: true,
  },
  {
    title: "Fill in your details",
    text: "Enter your personal, education and contact details. Make sure everything is accurate and complete.",
  },
  {
    title: "Upload your documents",
    text: "Add the documents the intake asks for. Accepted file types and sizes are shown on the form.",
    link: { label: "See the documents list", href: "#documents" },
    tbc: true,
  },
  {
    title: "Review and submit",
    text: "Check every section, then submit. Whether you can change your application afterwards is explained here once confirmed.",
    tbc: true,
  },
  {
    title: "Track your progress",
    text: "Follow your application in your dashboard as it moves through the five stages.",
    link: { label: "Read the five stages", href: "/guide/five-stages" },
  },
];

export const TIPS: RequirementGroupData = {
  id: "tips",
  title: "Tips for a smooth application",
  items: [
    {
      label: "Apply in good time",
      text: "Each intake shows its dates. Do not leave it to the last day.",
    },
    {
      label: "Double-check your details",
      text: "Names, identity card number and contact details should match your documents.",
    },
    { label: "Keep documents clear", text: "Use clear, readable copies of your documents." },
    {
      label: "Keep your contact details active",
      text: "Check your email and phone so you do not miss updates.",
    },
  ],
};
