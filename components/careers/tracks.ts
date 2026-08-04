import { Star, Users, Wrench } from "lucide-react";
import type { LucideIcon } from "lucide-react";

// One source for the three tracks, shared by the landing/careers cards and /careers/tracks.
// Requirements live on the Eligibility pages. Descriptions, steps and roles are placeholder wording: replace with approved ATM copy.
export interface Track {
  id: "officer" | "enlistment" | "specialist";
  name: string;
  forWho: string;
  info: string;
  image: string;
  alt: string;
  // Keeps the subject in frame when the photo is cropped to the card
  position: string;
  icon: LucideIcon;
  // Tracks page
  intro: string;
  pathway: { title: string; text: string }[];
  roles: string[];
  // Plain labels for the comparison table; exact thresholds are on the Eligibility pages
  entry: string;
  training: string;
  start: string;
}

export const TRACKS: Track[] = [
  {
    id: "officer",
    name: "Officer",
    forWho: "For Degree holders and above. A minimum CGPA applies.",
    info: "Train at an officer academy, then lead people and units. You take on command and staff responsibility early in your career.",
    image: "/tracks/officer.jpg",
    alt: "Officer cadets in camouflage moving through grass during a field exercise",
    position: "50% 40%",
    icon: Star,
    intro:
      "Officers lead. You are commissioned after training at an officer academy, then take charge of a team, a unit or a staff function, and keep growing into higher command.",
    pathway: [
      {
        title: "Apply with a degree",
        text: "Join an officer intake open to degree holders in your service of choice.",
      },
      {
        title: "Officer cadet training",
        text: "Train at an academy in leadership, discipline and your service's core skills.",
      },
      {
        title: "Commission and command",
        text: "Take your first command or staff post, then develop through courses and postings.",
      },
    ],
    roles: [
      "Platoon or troop commander",
      "Staff officer",
      "Ship or squadron officer",
      "Instructor",
    ],
    entry: "Degree",
    training: "Officer cadet course at an academy",
    start: "Commissioned officer",
  },
  {
    id: "enlistment",
    name: "Enlistment",
    forWho: "For SPM, Diploma and equivalent. No CGPA is needed.",
    info: "Join as a soldier, sailor or airman. Learn a trade, build discipline and grow through the ranks with hands-on training.",
    image: "/tracks/enlistment.jpg",
    alt: "A drill sergeant giving instructions to a recruit",
    position: "50% 20%",
    icon: Users,
    intro:
      "Enlistment is where most careers start. You join as a soldier, sailor or airman, learn a trade and build your skills in a team, with a clear route up through the ranks.",
    pathway: [
      {
        title: "Apply with SPM or Diploma",
        text: "Join an enlistment intake for the service and trade you want.",
      },
      {
        title: "Recruit training",
        text: "Build fitness, discipline and the basics alongside your intake.",
      },
      {
        title: "Trade and promotion",
        text: "Learn your trade, join a unit and earn promotion as you gain experience.",
      },
    ],
    roles: [
      "Soldier, sailor or airman",
      "Technician or tradesperson",
      "Signaller or operator",
      "Drill and training staff",
    ],
    entry: "SPM, Diploma or equivalent",
    training: "Recruit training, then trade school",
    start: "Serviceman or servicewoman",
  },
  {
    id: "specialist",
    name: "Specialist",
    forWho: "For applicants with a professional skill or qualification that a role needs.",
    info: "Put your expertise to work in fields such as medicine, engineering, IT or aviation, in roles the services need to fill.",
    image: "/tracks/specialist.jpg",
    alt: "An aircraft technician working on equipment beside a jet engine",
    position: "50% 55%",
    icon: Wrench,
    intro:
      "Specialists bring a professional qualification the services need, such as an engineer, doctor or IT expert. You keep practising your profession, in uniform and with military training added.",
    pathway: [
      {
        title: "Apply for a specific role",
        text: "Specialist intakes are posted per role. Pick the one that matches your qualification.",
      },
      {
        title: "Military orientation",
        text: "Complete shorter military training suited to your role and entry level.",
      },
      {
        title: "Practise your profession",
        text: "Join a unit or hospital and grow your career in your own field.",
      },
    ],
    roles: [
      "Engineer",
      "Doctor, dentist or pharmacist",
      "IT and cyber specialist",
      "Legal officer",
    ],
    entry: "Professional qualification for a specific role",
    training: "Short military orientation course",
    start: "Role posted in the intake",
  },
];
