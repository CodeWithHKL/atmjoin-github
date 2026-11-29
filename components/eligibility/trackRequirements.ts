import type { RequirementGroupData } from "./data";
import type { Track } from "../careers/tracks";

// Requirements that belong to one track. The general rules live in REQUIREMENT_GROUPS.
// Wording is placeholder: anything that needs a real figure is marked tbc ("To be confirmed by ATM").
export interface TrackEligibility {
  intro: string;
  groups: RequirementGroupData[];
  // One line per application stage (see STAGES), saying what the stage means for this track
  stageNotes: string[];
  // What entering this track looks like in each service, keyed by branch slug
  services: Record<"army" | "navy" | "air-force", string>;
}

export const TRACK_ELIGIBILITY: Partial<Record<Track["id"], TrackEligibility>> = {
  officer: {
    intro: "What you need to join as an officer cadet, on top of the general requirements.",
    groups: [
      {
        id: "education",
        title: "Education",
        items: [
          { label: "Degree", text: "You hold a degree from a recognised institution." },
          {
            label: "Minimum CGPA",
            text: "Your degree meets the minimum CGPA for the intake.",
            tbc: true,
          },
          {
            label: "Field of study",
            text: "Some intakes ask for a particular field of study.",
            tbc: true,
          },
        ],
      },
      {
        id: "age",
        title: "Age",
        items: [
          {
            label: "Age range",
            text: "You are within the age range shown on the intake you apply to.",
          },
        ],
      },
      {
        id: "leadership",
        title: "Leadership and assessment",
        items: [
          {
            label: "Leadership potential",
            text: "Selection looks for initiative, judgement and the ability to lead a team.",
          },
          {
            label: "Assessment and interview",
            text: "You attend the assessment and interview stages of selection.",
          },
        ],
      },
      {
        id: "conditions",
        title: "Other conditions",
        items: [
          {
            label: "Officer training",
            text: "You accept the officer cadet course and the commission that follows.",
          },
          {
            label: "Service commitment",
            text: "You accept the length of service that applies to officers.",
            tbc: true,
          },
        ],
      },
    ],
    stageNotes: [
      "Your degree certificate and transcripts are checked along with your identity documents.",
      "A written test and assessment, with the pass score set for officer intakes.",
      "The medical examination required for officer cadets.",
      "The fitness benchmarks for officer cadets.",
      "A panel looks at your potential to lead and your motivation to serve as an officer.",
    ],
    services: {
      army: "Officer cadets train at an Army officer academy and are commissioned into a corps or regiment.",
      navy: "Officer cadets train for sea and shore roles and are commissioned into a Navy branch.",
      "air-force":
        "Officer cadets train for flying and ground roles and are commissioned into an Air Force branch.",
    },
  },
  enlistment: {
    intro:
      "What you need to join as a soldier, sailor or airman, on top of the general requirements.",
    groups: [
      {
        id: "education",
        title: "Education",
        items: [
          {
            label: "SPM, Diploma or equivalent",
            text: "You hold an SPM, a diploma or an equivalent qualification.",
          },
          {
            label: "Subject results",
            text: "Your results meet the minimum for the trade or intake.",
            tbc: true,
          },
        ],
      },
      {
        id: "age",
        title: "Age",
        items: [
          {
            label: "Age range",
            text: "You are within the age range shown on the intake you apply to.",
          },
        ],
      },
      {
        id: "aptitude",
        title: "Aptitude and trade",
        items: [
          { label: "Aptitude", text: "You pass the aptitude assessment for the intake." },
          {
            label: "Trade or specialty",
            text: "Some trades ask for particular subjects or qualifications.",
            tbc: true,
          },
        ],
      },
      {
        id: "conditions",
        title: "Other conditions",
        items: [
          {
            label: "Recruit training",
            text: "You accept recruit training and the trade course that follows.",
          },
          {
            label: "Service commitment",
            text: "You accept the length of service that applies to enlisted personnel.",
            tbc: true,
          },
        ],
      },
    ],
    stageNotes: [
      "Your SPM or diploma results are checked along with your identity documents.",
      "An aptitude assessment, with the pass score set for the trade or intake.",
      "The medical examination required for recruits.",
      "The fitness benchmarks for recruits.",
      "A panel looks at your attitude, discipline and motivation to serve.",
    ],
    services: {
      army: "Recruits train as soldiers, then take a trade course and join a corps, regiment or unit.",
      navy: "Recruits train as sailors, then take a trade course and join a ship or shore unit.",
      "air-force":
        "Recruits train as airmen and airwomen, then take a trade course and join a base unit.",
    },
  },
  specialist: {
    intro: "What you need to join with a professional skill, on top of the general requirements.",
    groups: [
      {
        id: "qualification",
        title: "Qualification",
        items: [
          {
            label: "Qualification for the role",
            text: "You hold the professional qualification the role asks for, such as a degree in engineering or medicine.",
            more: { label: "See the specialist roles", href: "/careers#specialist-roles" },
          },
          {
            label: "Degree and minimum CGPA",
            text: "In this portal, specialist intakes ask for a degree with a minimum CGPA, like officer intakes.",
            tbc: true,
          },
          {
            label: "Registration or licence",
            text: "Where the profession requires it, you are registered or licensed to practise.",
            tbc: true,
          },
          {
            label: "Experience",
            text: "Some roles ask for a minimum period of experience.",
            tbc: true,
          },
        ],
      },
      {
        id: "age",
        title: "Age",
        items: [
          {
            label: "Age range",
            text: "You are within the age range shown on the intake you apply to.",
          },
        ],
      },
      {
        id: "intake",
        title: "Applying for a role",
        items: [
          {
            label: "A specific role",
            text: "Specialist intakes are posted per role. You apply to the one that matches your qualification.",
          },
          {
            label: "Role requirements",
            text: "Each role lists its own qualification, experience and conditions.",
            tbc: true,
          },
        ],
      },
      {
        id: "conditions",
        title: "Other conditions",
        items: [
          {
            label: "Military orientation",
            text: "You accept the military orientation course for your role.",
          },
          {
            label: "Service commitment",
            text: "You accept the length of service that applies to specialists.",
            tbc: true,
          },
        ],
      },
    ],
    stageNotes: [
      "Your professional certificates and licence are checked along with your identity documents.",
      "An assessment suited to the role, with the pass score set for the intake.",
      "The medical examination required for your role.",
      "The fitness benchmarks set for specialists.",
      "A panel looks at your professional experience and how you will fit the role.",
    ],
    services: {
      army: "Specialists join the Army in roles such as medical, engineering and IT, with a short military orientation.",
      navy: "Specialists join the Navy in roles such as engineering and medical, on ships and at shore bases.",
      "air-force":
        "Specialists join the Air Force in roles such as engineering and technical support on air bases.",
    },
  },
};
