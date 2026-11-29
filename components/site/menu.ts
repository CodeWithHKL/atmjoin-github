import { BRANCHES } from "../branches/data";

export interface SubItem {
  label: string;
  href: string;
}

export interface MenuItem {
  label: string;
  href: string;
  sub?: SubItem[];
}

// One place for menu text and structure. Every main item has its own page (href); children are subpages.
export const MENU: MenuItem[] = [
  { label: "Home", href: "/" },
  {
    label: "Branches",
    href: "/branches",
    sub: BRANCHES.map((b) => ({ label: `${b.name} (${b.abbr})`, href: `/branches/${b.slug}` })),
  },
  {
    label: "Careers",
    href: "/careers",
    sub: [
      { label: "Tracks", href: "/careers/tracks" },
      { label: "Intakes", href: "/careers/intakes" },
      { label: "Find your fit", href: "/find-your-fit" },
    ],
  },
  {
    label: "Eligibility",
    href: "/eligibility",
    sub: [
      { label: "General requirements", href: "/eligibility/general" },
      { label: "Officer", href: "/eligibility/officer" },
      { label: "Enlistment", href: "/eligibility/enlistment" },
      { label: "Specialist", href: "/eligibility/specialist" },
      { label: "Medical and Physical", href: "/eligibility/medical-and-physical" },
    ],
  },
  {
    label: "Life in ATM",
    href: "/life-in-atm",
    sub: [
      { label: "Benefits", href: "/life-in-atm/benefits" },
      { label: "People stories", href: "/life-in-atm/stories" },
    ],
  },
  {
    label: "Guide",
    href: "/guide",
    sub: [
      { label: "How to apply", href: "/guide/how-to-apply" },
      { label: "The five stages", href: "/guide/five-stages" },
      { label: "Offers and waitlist", href: "/guide/offers-and-waitlist" },
      { label: "FAQ", href: "/guide/faq" },
      { label: "Contact", href: "/guide/contact" },
    ],
  },
];
