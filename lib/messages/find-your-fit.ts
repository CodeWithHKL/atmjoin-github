import type { Branch, EducationLevel, Track } from "@/generated/prisma/enums";
import type { TrackBlocker } from "@/lib/fit";

// Text for the Find Your Fit quiz. Option keys match the ids in lib/fit.ts.
export const findYourFitMessages = {
  pageTitle: "Find your fit",
  intro:
    "Not sure which branch or track suits you? Answer a few quick questions and we will suggest where you might fit, and show what is open right now.",
  facts: ["About 2 minutes", "No account needed", "Not an assessment"],
  privacy: "Your answers stay on this device. Nothing is saved or sent.",
  start: "Start",
  back: "Back",
  next: "Next",
  seeResult: "See my result",
  loadingResult: "Working out your result...",
  restart: "Start again",
  progress: (current: number, total: number) => `Question ${current} of ${total}`,
  pickUpTo: (n: number) => `Pick up to ${n}.`,
  pickOne: "Pick one.",

  questions: {
    age: "How old are you?",
    education: "What is the highest education you have, or will have soon?",
    cgpa: "What is your CGPA?",
    preferredTrack: "Which role sounds most like you?",
    workplace: "Where would you most like to work?",
    interests: "What interests you?",
    timeAway: "How do you feel about time away from home?",
    team: "What kind of team suits you?",
  },

  numberLabel: { age: "Age in years", cgpa: "CGPA (0.00 to 4.00)" },
  numberError: { age: "Enter your age in whole years, such as 21.", cgpa: "Enter a CGPA from 0.00 to 4.00, such as 3.20." },

  education: {
    SPM: "SPM",
    DIPLOMA: "Diploma",
    DEGREE: "Degree",
  } satisfies Record<EducationLevel, string>,

  preferredTrack: {
    OFFICER: { label: "Lead and plan", hint: "Be responsible for a team. This is the Officer track." },
    ENLISTMENT: { label: "Start hands-on", hint: "Learn on the job from day one. This is the Enlistment track." },
    SPECIALIST: {
      label: "Use a professional skill",
      hint: "Such as engineering, medicine or law. This is the Specialist track.",
    },
  } satisfies Record<Track, { label: string; hint: string }>,

  options: {
    workplace: {
      land: "On land, outdoors and in the field",
      sea: "At sea, on ships",
      air: "In the air or around aircraft",
      unsure: "Not sure yet",
    },
    interests: {
      outdoor: "Outdoor and survival skills",
      ships: "Ships and the sea",
      aviation: "Aviation and flying",
      engineering: "Engineering and machines",
      electronics: "Radar, electronics and IT",
      logistics: "Logistics and planning",
    },
    timeAway: {
      weeksAtSea: "Fine with weeks at sea",
      fieldCamp: "Fine with days at a field camp",
      backToBase: "I prefer returning to base most days",
    },
    team: {
      largeGround: "A large team on the ground",
      tightCrew: "A tight crew in close quarters",
      specialistTeam: "A small specialist team supporting missions",
    },
  } as Record<string, Record<string, string>>,

  result: {
    eyebrow: "Your suggestion",
    emblemAlt: (branch: string) => `${branch} emblem`,
    title: (branch: string, track: string | null) => (track ? `${branch}, ${track}` : branch),
    branchReason: {
      ARMY: "Your answers lean towards the land: field work, the outdoors and large teams on the ground.",
      NAVY: "Your answers lean towards the sea: ships, time away and a close crew.",
      AIR_FORCE: "Your answers lean towards the air: aircraft, technology and small specialist teams.",
    } satisfies Record<Branch, string>,
    matchHeading: "How your answers match each branch",
    matchNote:
      "The percentage shows how well your answers match each branch. It is not your chance of being selected.",
    matchLabel: (branch: string, percent: number) => `${branch}: ${percent}% match`,
    tracksHeading: "Tracks you meet on paper",
    tracksNote:
      "Based on the usual limits. Each intake sets its own criteria, so check the intake before you apply.",
    eligible: "You meet the usual requirements",
    eligibleByIntake: (n: number) =>
      `Outside the usual requirements, but ${n} open ${n === 1 ? "intake fits" : "intakes fit"} your answers`,
    preferredClosed: (preferred: string, suggested: string) =>
      `${preferred} is not open to you yet, so we suggest ${suggested} instead.`,
    noTrack:
      "None of the tracks fits your answers yet. The requirements below show what would change that.",
    noTrackHere: (branch: string) =>
      `No ${branch} track fits your answers right now, but another branch has an open intake that does.`,
    blockers: {
      TOO_YOUNG: "You need to be at least 18",
      TOO_OLD: "You are over this track's usual age limit",
      EDUCATION: "Needs a degree",
      CGPA: "Needs a CGPA of 2.50 or above",
    } satisfies Record<TrackBlocker, string>,
    openHeading: "Open intakes that fit your answers",
    openNone: "No open intake fits your answers right now.",
    openMisses: (n: number, branch: string, track: string) =>
      `${n} ${branch} ${track} ${n === 1 ? "intake is" : "intakes are"} open, but you do not meet the age, education or CGPA ${n === 1 ? "it asks" : "they ask"} for.`,
    openShown: (shown: number, total: number) => `Showing the best ${shown} of ${total}.`,
    openDetails: (branch: string, track: string, ageMin: number, ageMax: number, closes: string) =>
      `${branch}, ${track}. Age ${ageMin} to ${ageMax}. Closes ${closes}.`,
    openNote: "Citizenship and documents are checked when you apply.",
    seeAll: "See all intakes",
    exploreBranch: (branch: string) => `Explore the ${branch}`,
    trackRequirements: (track: string) => `${track} requirements`,
    disclaimer:
      "This is a suggestion based on the project's own assumptions, not an official ATM assessment.",
  },
};
