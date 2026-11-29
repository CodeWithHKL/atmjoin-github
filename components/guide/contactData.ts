import { CircleHelp, Layers, ListChecks } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { RequirementGroupData } from "../eligibility/data";

// Placeholder contact details: replace with the real recruitment line, mailbox and headquarters address.
// Nothing here is real; every value is draft.
export const CONTACT = {
  phone: { label: "03-0000 0000", href: "tel:+60300000000" },
  email: { label: "recruitment@example.gov.my", href: "mailto:recruitment@example.gov.my" },
  address: "Markas Angkatan Tentera Malaysia, Kem Perdana Sungai Besi, 57000 Kuala Lumpur",
};

export const mapsUrl = (address: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;

// Recruitment contacts per service, keyed by branch slug (placeholders; locations reuse the placeholder bases on the intake cards)
export const SERVICE_CONTACTS: Record<
  "army" | "navy" | "air-force",
  {
    phone: { label: string; href: string };
    email: { label: string; href: string };
    location: string;
  }
> = {
  army: {
    phone: { label: "03-0000 0001", href: "tel:+60300000001" },
    email: {
      label: "army.recruitment@example.gov.my",
      href: "mailto:army.recruitment@example.gov.my",
    },
    location: "Kem Segenting, Port Dickson, Negeri Sembilan",
  },
  navy: {
    phone: { label: "03-0000 0002", href: "tel:+60300000002" },
    email: {
      label: "navy.recruitment@example.gov.my",
      href: "mailto:navy.recruitment@example.gov.my",
    },
    location: "Pangkalan TLDM Lumut, Lumut, Perak",
  },
  "air-force": {
    phone: { label: "03-0000 0003", href: "tel:+60300000003" },
    email: {
      label: "airforce.recruitment@example.gov.my",
      href: "mailto:airforce.recruitment@example.gov.my",
    },
    location: "Pangkalan Udara Subang, Subang, Selangor",
  },
};

export interface QuickLink {
  title: string;
  text: string;
  href: string;
  icon: LucideIcon;
}

export const BEFORE_CONTACT: QuickLink[] = [
  { title: "FAQ", text: "Answers to common questions.", href: "/guide/faq", icon: CircleHelp },
  {
    title: "How to apply",
    text: "Step by step, from intake to submission.",
    href: "/guide/how-to-apply",
    icon: ListChecks,
  },
  {
    title: "The five stages",
    text: "What happens after you apply.",
    href: "/guide/five-stages",
    icon: Layers,
  },
];

export const MESSAGE_CHECKLIST: RequirementGroupData = {
  id: "message",
  title: "What to include in your message",
  items: [
    { label: "Your full name", text: "As it appears on your identity card." },
    { label: "Your identity card number", text: "So the team can find your application." },
    { label: "The intake you applied for", text: "Name the service, track and intake." },
    {
      label: "Your application code",
      text: "Shown under My applications, for example APP-ARMY-2026-0001.",
    },
    { label: "A daytime phone number", text: "In case a call is the quickest way to help." },
  ],
};
