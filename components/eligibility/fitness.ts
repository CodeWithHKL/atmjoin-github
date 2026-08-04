import type { Requirement } from "./data";

// Safety-relevant and ATM-specific: no tests, scores, timings or conditions are invented here.
// Anything that needs a real standard is marked tbc and shown as "To be confirmed by ATM". Wording is placeholder.
export const MEDICAL_ITEMS: Requirement[] = [
  { label: "General health check", text: "A doctor checks your overall health." },
  {
    label: "Vision and hearing",
    text: "Your eyesight and hearing are tested against the standard for your track.",
    tbc: true,
  },
  {
    label: "Medical conditions",
    text: "Any existing or past condition is reviewed by a doctor. Declare it honestly on your application.",
  },
  {
    label: "Further tests",
    text: "The doctors may ask for extra tests or a follow-up visit.",
    tbc: true,
  },
  {
    label: "Medical standard",
    text: "You meet the medical standard for your track and service.",
    tbc: true,
  },
];

export const FITNESS_ITEMS: Requirement[] = [
  {
    label: "Endurance",
    text: "Your stamina is tested, for example over a distance or a set time.",
    tbc: true,
  },
  {
    label: "Strength",
    text: "Your muscular strength and endurance are tested with bodyweight exercises.",
    tbc: true,
  },
  { label: "Agility", text: "Your speed and coordination may be tested.", tbc: true },
  {
    label: "Benchmarks",
    text: "The benchmarks you must reach can differ by track and service.",
    tbc: true,
  },
];

export const PREPARE_ITEMS: Requirement[] = [
  {
    label: "Train regularly",
    text: "Build up gradually, with running and bodyweight exercises, well before your date.",
  },
  {
    label: "Look after yourself",
    text: "Sleep well, eat well and drink enough water, especially in the week before.",
  },
  {
    label: "See your own doctor",
    text: "If you know of a health condition, talk to your doctor before you apply.",
  },
  {
    label: "Bring your documents",
    text: "Take your identity card and any papers the intake asks for.",
  },
];

export const DAY_STEPS: { title: string; text: string }[] = [
  { title: "Check in", text: "Arrive at the selection centre and register with your documents." },
  { title: "Medical examination", text: "Doctors carry out your health check." },
  { title: "Fitness test", text: "You take the fitness test for your track." },
  { title: "Results", text: "Your results are recorded and you move to the next stage." },
];
