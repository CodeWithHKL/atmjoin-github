import { Brain, Dumbbell, FileCheck, HeartPulse, MessagesSquare } from "lucide-react";
import type { LucideIcon } from "lucide-react";

// The five application stages, in order. One list for the home page stepper, the track eligibility pages and the Guide.
// Wording is placeholder: replace with approved ATM copy.
export interface Stage {
  title: string;
  text: string;
  icon: LucideIcon;
}

export const STAGES: Stage[] = [
  { title: "Verification", text: "Details and documents checked", icon: FileCheck },
  { title: "Aptitude", text: "Meet the pass score", icon: Brain },
  { title: "Medical", text: "Health check", icon: HeartPulse },
  { title: "Physical", text: "Fitness benchmarks", icon: Dumbbell },
  { title: "Interview", text: "Meet the panel", icon: MessagesSquare },
];
