import { Cog, Cpu, HeartPulse, Pill, Scale, Smile, Stethoscope, Wrench } from "lucide-react";
import type { LucideIcon } from "lucide-react";

// Specialist intakes are posted per role. Role names and descriptions are placeholder wording: replace with the real list and approved ATM copy.
export interface SpecialistRole {
  id: string;
  title: string;
  text: string;
  icon: LucideIcon;
}

export const SPECIALIST_ROLES: SpecialistRole[] = [
  {
    id: "engineer",
    title: "Engineer",
    text: "Design, build and maintain the systems and structures the services rely on.",
    icon: Cog,
  },
  {
    id: "doctor",
    title: "Doctor",
    text: "Treat personnel and communities in camp, on base and in the field.",
    icon: Stethoscope,
  },
  {
    id: "dentist",
    title: "Dentist",
    text: "Look after the dental health of servicemen and servicewomen.",
    icon: Smile,
  },
  {
    id: "pharmacist",
    title: "Pharmacist",
    text: "Manage medicines and support clinical care across the services.",
    icon: Pill,
  },
  {
    id: "nurse",
    title: "Nurse and allied health",
    text: "Provide patient care and clinical support in hospitals and units.",
    icon: HeartPulse,
  },
  {
    id: "it",
    title: "IT and cyber specialist",
    text: "Protect networks and build the systems that keep units connected.",
    icon: Cpu,
  },
  {
    id: "legal",
    title: "Legal officer",
    text: "Advise commanders and support military justice and administration.",
    icon: Scale,
  },
  {
    id: "technician",
    title: "Technician",
    text: "Keep aircraft, vessels and vehicles ready with specialist technical skills.",
    icon: Wrench,
  },
];
