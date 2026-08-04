import { Banknote, GraduationCap, Heart, Home, Stethoscope, TrendingUp } from "lucide-react";
import type { LucideIcon } from "lucide-react";

// Generic placeholder wording: no pay figures, allowances, housing terms or entitlements. Replace with approved ATM copy.
export interface Benefit {
  id: string;
  title: string;
  text: string;
  icon: LucideIcon;
}

export const BENEFIT_HIGHLIGHTS: Benefit[] = [
  {
    id: "pay",
    title: "Pay and allowances",
    text: "A regular salary with allowances that grow with your rank and service.",
    icon: Banknote,
  },
  {
    id: "housing",
    title: "Housing and facilities",
    text: "Accommodation and facilities in camps, bases and quarters.",
    icon: Home,
  },
  {
    id: "medical",
    title: "Medical care",
    text: "Healthcare for you while you serve, through the services' own medical facilities.",
    icon: Stethoscope,
  },
  {
    id: "education",
    title: "Education and training",
    text: "Courses and qualifications that build your skills for service and beyond.",
    icon: GraduationCap,
  },
  {
    id: "growth",
    title: "Career growth",
    text: "Clear routes to promotion, new roles and greater responsibility.",
    icon: TrendingUp,
  },
  {
    id: "family",
    title: "Support for your family",
    text: "Welfare and community support for the people who stand behind you.",
    icon: Heart,
  },
];

export interface ServiceTheme {
  title: string;
  text: string;
  image: string;
  alt: string;
  position?: string;
}

export const SERVICE_THEMES: ServiceTheme[] = [
  {
    title: "Teamwork and brotherhood",
    text: "You train, work and rely on the people beside you. The bonds you build in service often last a lifetime.",
    image: "/tracks/enlistment.jpg",
    alt: "A drill sergeant giving instructions to a recruit",
    position: "50% 20%",
  },
  {
    title: "Learning and growing",
    text: "Every posting teaches something new, from technical skills to leadership, with training along the way.",
    image: "/hero/benefits.jpg",
    alt: "Malaysian Armed Forces personnel in a classroom session on patient evacuation",
  },
  {
    title: "Serving the nation",
    text: "Your work protects the country and helps communities in times of need, on land, at sea and in the air.",
    image: "/branches/navy/seamanship.jpg",
    alt: "Navy crew plotting a course on a ship's bridge",
    position: "50% 50%",
  },
];

// Full benefits list for /life-in-atm/benefits. The first six ids match BENEFIT_HIGHLIGHTS so the cards can deep-link.
// Generic descriptions only: anything needing a real amount, rate or rule is marked tbc ("To be confirmed by ATM").
export interface BenefitItem {
  label: string;
  text: string;
  // Tracks the benefit is limited to; leave out when it applies to everyone
  appliesTo?: ("officer" | "enlistment" | "specialist")[];
  tbc?: boolean;
}

export interface BenefitGroupData {
  id: string;
  title: string;
  intro: string;
  items: BenefitItem[];
}

export const BENEFIT_GROUPS: BenefitGroupData[] = [
  {
    id: "pay",
    title: "Pay and allowances",
    intro: "A regular salary, with allowances for the duties and postings you take on.",
    items: [
      { label: "Monthly salary", text: "Paid according to your rank and grade.", tbc: true },
      {
        label: "Increments",
        text: "Your pay grows with years of service and promotion.",
        tbc: true,
      },
      {
        label: "Allowances",
        text: "Extra pay for certain duties, postings and conditions of service.",
        tbc: true,
      },
    ],
  },
  {
    id: "housing",
    title: "Housing and facilities",
    intro: "A place to live and the facilities to keep fit and relax.",
    items: [
      {
        label: "Accommodation",
        text: "Living quarters in camps and bases while you serve.",
        tbc: true,
      },
      { label: "Family quarters", text: "Housing for families where available.", tbc: true },
      { label: "Recreation", text: "Sports and recreation facilities on camps and bases." },
    ],
  },
  {
    id: "medical",
    title: "Medical care",
    intro: "Healthcare for you while you serve.",
    items: [
      { label: "Your healthcare", text: "Treatment through the services' own medical facilities." },
      { label: "Family coverage", text: "Healthcare cover for your dependants.", tbc: true },
    ],
  },
  {
    id: "education",
    title: "Education and training",
    intro: "Courses and qualifications that build your skills.",
    items: [
      {
        label: "In-service courses",
        text: "Training for your role and for the next step in your career.",
      },
      {
        label: "Professional qualifications",
        text: "Support to gain recognised qualifications.",
        tbc: true,
      },
      { label: "Further study", text: "Opportunities to study while you serve.", tbc: true },
    ],
  },
  {
    id: "growth",
    title: "Career growth",
    intro: "A clear path to more responsibility.",
    items: [
      {
        label: "Promotion",
        text: "Advance through the ranks as you gain experience and pass your courses.",
      },
      { label: "Postings", text: "Move between units and locations, and take on new roles." },
      {
        label: "Leadership development",
        text: "Command and leadership courses.",
        appliesTo: ["officer"],
      },
      {
        label: "Trade progression",
        text: "Advanced trade courses as you progress.",
        appliesTo: ["enlistment"],
      },
      {
        label: "Professional development",
        text: "Keep your professional skills current in role.",
        appliesTo: ["specialist"],
      },
    ],
  },
  {
    id: "family",
    title: "Family and welfare",
    intro: "Support for the people who stand behind you.",
    items: [
      {
        label: "Welfare support",
        text: "Services to help you and your family during your service.",
      },
      { label: "Children's education", text: "Support for your children's schooling.", tbc: true },
      { label: "Community", text: "Family and community activities around camps and bases." },
    ],
  },
  {
    id: "leave",
    title: "Leave and time off",
    intro: "Time to rest and be with family.",
    items: [
      { label: "Annual leave", text: "Paid leave each year.", tbc: true },
      { label: "Special leave", text: "Leave for specific circumstances.", tbc: true },
    ],
  },
  {
    id: "after-service",
    title: "After service",
    intro: "Support when your service ends.",
    items: [
      {
        label: "Retirement and pension",
        text: "Retirement benefits after the qualifying period of service.",
        tbc: true,
      },
      { label: "Resettlement", text: "Help to prepare for life after the ATM." },
      {
        label: "Second career",
        text: "The skills and experience you gain carry into civilian work.",
      },
    ],
  },
];
