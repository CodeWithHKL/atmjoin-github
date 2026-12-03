import { Gift, SearchX } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ApplyStep } from "./applyData";
import { pickFaqs } from "./faq";
import type { Faq } from "./faq";

// Explains decisions ATM makes: nothing binding is stated (response windows, holding several offers,
// declining, reapplication, reporting dates). Anything of that kind is marked tbc. Placeholder wording.
export interface Outcome {
  id: string;
  title: string;
  text: string;
  action: string;
  icon: LucideIcon;
}

export const OUTCOMES: Outcome[] = [
  {
    id: "offer",
    title: "Offer",
    text: "You have been selected for a place in the intake.",
    action: "Read your offer and respond.",
    icon: Gift,
  },
  {
    id: "not-selected",
    title: "Not selected this time",
    text: "You did not pass a stage, or you passed every stage but were not ranked high enough for a place.",
    action: "Look at other intakes and tracks.",
    icon: SearchX,
  },
];

export const OFFER_STEPS: ApplyStep[] = [
  {
    title: "Read your offer carefully",
    text: "Your offer shows the intake, the track and what you are being offered.",
  },
  {
    title: "Accept or decline",
    text: "Answer under My applications by the date shown on your offer: you have until the end of that day, Malaysia time. Accepting withdraws your other applications. Without an answer by then, the offer lapses.",
  },
  {
    title: "Complete any conditions",
    text: "Your offer lists anything you still need to do, such as further checks.",
    tbc: true,
  },
  {
    title: "Get ready to report",
    text: "Your reporting date and what to bring are explained here once confirmed.",
    tbc: true,
  },
];

export const NEXT_IF_NOT_SELECTED: { label: string; href: string }[] = [
  { label: "View open intakes", href: "/careers/intakes" },
  { label: "Compare the three tracks", href: "/careers/tracks" },
  { label: "Find your fit", href: "/find-your-fit" },
];

export const OFFER_FAQS: Faq[] = pickFaqs(["result", "several", "no-answer", "ask"]);
