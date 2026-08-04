// What happens in each application stage and how to prepare. Names, order and icons come from STAGES.
// Placeholder wording explaining a process ATM defines: no pass scores, timings, retake rules or assessments are stated;
// anything of that kind is listed in tbc and shown as "To be confirmed by ATM".
export interface StageDetail {
  whatHappens: string[];
  prepare: string[];
  tbc: string[];
  link?: { label: string; href: string };
}

export const STAGE_DETAILS: Record<string, StageDetail> = {
  Verification: {
    whatHappens: [
      "Your details are checked against your application.",
      "Your documents are checked to confirm they are genuine and complete.",
    ],
    prepare: [
      "Use clear copies of your documents.",
      "Make sure the details you entered match your documents.",
    ],
    tbc: ["How long verification takes", "What happens if a document is missing"],
    link: { label: "See the documents list", href: "/guide/how-to-apply#documents" },
  },
  Aptitude: {
    whatHappens: [
      "You take an assessment suited to your track.",
      "Your result is compared with the pass score set for the intake.",
    ],
    prepare: [
      "Get a good night's sleep before the assessment.",
      "Arrive in good time with your identity card.",
    ],
    tbc: ["The pass score", "The format and length of the assessment", "Whether you can retake it"],
  },
  Medical: {
    whatHappens: [
      "A doctor examines your health against the standard for your track.",
      "You may be asked to return for further tests.",
    ],
    prepare: [
      "Be honest about any medical condition.",
      "Talk to your own doctor first if you have a known condition.",
    ],
    tbc: ["The medical standard for each track", "What happens if you do not pass"],
    link: { label: "Medical and Physical requirements", href: "/eligibility/medical-and-physical" },
  },
  Physical: {
    whatHappens: [
      "You take the fitness test for your track.",
      "Your results are measured against the benchmarks set for your track.",
    ],
    prepare: ["Train regularly and build up gradually.", "Eat and sleep well in the days before."],
    tbc: ["The fitness events and benchmarks", "What happens if you do not reach them"],
    link: { label: "Medical and Physical requirements", href: "/eligibility/medical-and-physical" },
  },
  Interview: {
    whatHappens: [
      "You meet a panel who talk with you about your application and your goals.",
      "The panel looks at your motivation and how you would fit the role.",
    ],
    prepare: [
      "Think about why you want to serve and why this track.",
      "Be ready to talk about your education, experience and interests.",
    ],
    tbc: ["Who is on the panel", "How long the interview lasts"],
  },
};
