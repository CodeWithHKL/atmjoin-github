import { Clock, Gift, SearchX } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ApplyStep } from "./applyData";
import { pickFaqs } from "./faq";
import type { Faq } from "./faq";

// Explains decisions ATM makes: nothing binding is stated (response windows, waitlist ranking or release, holding several
// offers, declining, reapplication, reporting dates). Anything of that kind is marked tbc. Placeholder wording.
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
    id: "waitlist",
    title: "Waitlist",
    text: "You met the standard, but no place is free yet. A place may open up.",
    action: "Check your notifications for an offer.",
    icon: Clock,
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
    text: "Answer under My applications by the date shown on your offer: you have until the end of that day, Malaysia time. Accepting withdraws your other applications. Without an answer by then, the place can go to the next person on the waitlist.",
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

export const WAITLIST_STEPS: ApplyStep[] = [
  {
    title: "You hold a place on the waitlist",
    text: "Places can open up if others decline or more places become available.",
  },
  {
    title: "Places are offered in ranking order",
    text: "When a place frees up, the recruiters offer it to the highest-ranked person on the waitlist. You then get the same time to answer as everyone else.",
  },
  {
    title: "Check your notifications",
    text: "An offer appears in your notifications and under My applications. The portal does not send email or text messages.",
  },
  {
    title: "Tell us if you change your mind",
    text: "Withdraw from the waitlist under My applications, as you would any application.",
  },
];

export const NEXT_IF_NOT_SELECTED: { label: string; href: string }[] = [
  { label: "View open intakes", href: "/careers/intakes" },
  { label: "Compare the three tracks", href: "/careers/tracks" },
  { label: "Find your fit", href: "/find-your-fit" },
];

export const OFFER_FAQS: Faq[] = pickFaqs(["result", "several", "waitlist-meaning", "ask"]);
