import { ClipboardList, FileText, ShieldCheck } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { RequirementGroupData } from "../eligibility/data";

// How applying works in this portal. ATM's own rules (fees, deadlines beyond the intake dates) stay marked tbc
// ("To be confirmed by ATM"); anything the portal itself decides is stated as it works. Keep in step with the app.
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
    title: "Create an account",
    text: "Sign up with your email address and a password. You need an account to apply.",
    link: { label: "Create an account", href: "/signup" },
  },
  {
    title: "Fill in your profile",
    text: "Enter your personal, education and contact details once, on your profile. Make sure everything is accurate and matches your documents.",
  },
  {
    title: "Upload your documents",
    text: "Upload a copy of your identity card, your highest academic certificate and a photo before you apply, plus anything the intake asks for. PDF, JPEG or PNG, up to 5 MB each.",
    link: { label: "See the documents list", href: "#documents" },
  },
  {
    title: "Review and submit",
    text: "The intake's form shows your details and the files that will be sent. Add any extra information the intake asks for, then submit. You cannot change an application once it is sent: you can withdraw it before the interview stage, and apply again while the intake is open.",
  },
  {
    title: "Track your progress",
    text: "Follow your application under My applications as it moves through the five stages. Updates appear in your notifications.",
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
      label: "Check your notifications",
      text: "Updates about your application appear in the portal, not by email or text message. Log in regularly.",
    },
  ],
};
