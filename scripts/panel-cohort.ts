import type { Branch, Gender, Stage } from "@/generated/prisma/enums";

// Shared by demo-panel.demo.ts and demo-panel-fill.demo.ts. All names and contact details are invented.

export interface PanelSet {
  key: "main" | "rehearsal";
  branch: Branch;
  /** Open intake that new applicants can join. */
  liveTitle: string;
  /** Intake waiting at final selection. */
  selectionTitle: string;
  location: string;
  /** Marks generated accounts. The fill command only enters results for these. */
  emailPrefix: string;
  /** An applicant with a complete profile and documents, ready to apply. */
  backup: { email: string; fullName: string; phone: string };
  seed: number;
}

export const PANEL_SETS: Record<PanelSet["key"], PanelSet> = {
  main: {
    key: "main",
    branch: "ARMY",
    liveTitle: "Army Enlistment Intake 3/2026",
    selectionTitle: "Army Enlistment Intake 2/2026",
    location: "Kem Segenting, Port Dickson, Negeri Sembilan",
    emailPrefix: "panel.army.",
    backup: { email: "evaluator.army@demo.atmjoin.test", fullName: "Daniel Haris bin Azlan", phone: "012-000 0001" },
    seed: 3026,
  },
  rehearsal: {
    key: "rehearsal",
    branch: "NAVY",
    liveTitle: "Navy Enlistment Intake 3/2026",
    selectionTitle: "Navy Enlistment Intake 2/2026",
    location: "Pangkalan TLDM Lumut, Perak",
    emailPrefix: "panel.navy.",
    backup: { email: "evaluator.navy@demo.atmjoin.test", fullName: "Adam Haikal bin Suffian", phone: "012-000 0002" },
    seed: 4026,
  },
};

/** Empty open intake for SPM holders, used to show the limit on active applications. */
export const LIMIT_INTAKE = {
  branch: "AIR_FORCE",
  title: "Air Force Enlistment Intake 3/2026",
  location: "Pangkalan Udara Subang, Selangor",
} as const satisfies { branch: Branch; title: string; location: string };

export type Pick = (min: number, max: number) => number;

/** Seeded generator, so every load gives the same people and results. */
export function makePick(seed: number): Pick {
  let state = seed;
  return (min, max) => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return min + Math.floor((state / 4294967296) * (max - min + 1));
  };
}

const MALAY_MALE = ["Muhammad Aiman", "Ahmad Danial", "Mohd Hafiz", "Amirul Hakim", "Syafiq Iskandar", "Faris Imran", "Haziq Firdaus", "Irfan Hakimi", "Nazrin Azlan", "Luqman Hakim", "Adam Rayyan", "Iqbal Hazim", "Khairul Anuar", "Zulhilmi", "Akmal Naim", "Hariz Fikri", "Shahrul Nizam", "Azri Danish", "Aqil Haikal", "Fakhrul Razi", "Izzat Hakimi", "Syahmi Aqil", "Ridzuan", "Hafizuddin"];
const MALAY_FEMALE = ["Nur Aisyah", "Nurul Izzati", "Farah Nadia", "Aina Sofea", "Nur Syahirah", "Puteri Balqis", "Alya Maisarah", "Hani Amira", "Zarina Atiqah", "Nur Hidayah", "Siti Khadijah", "Amira Natasha", "Nadia Husna", "Wan Nur Iman"];
const MALAY_FATHER = ["Rahman", "Ismail", "Hassan", "Abdullah", "Yusof", "Salleh", "Karim", "Zakaria", "Rosli", "Azman", "Hamzah", "Kamarudin", "Shamsul", "Mansor", "Ghazali", "Jamaluddin", "Rashid", "Mustafa", "Ibrahim", "Sulaiman"];
const CHINESE_SURNAME = ["Tan", "Lim", "Ng", "Ong", "Goh", "Chan", "Teh", "Khoo", "Loh", "Wong", "Lee", "Yap", "Lau", "Cheah"];
const CHINESE_MALE = ["Wei Liang", "Zhi Hao", "Kah Seng", "Kai Xuan", "Jun Hao", "Wei Kang", "Boon Keat", "Yi Xiang", "Jia Jun", "Zi Yang"];
const CHINESE_FEMALE = ["Jia Wen", "Mei Ling", "Shu Ying", "Hui Min", "Xin Yi", "Pei Shan", "Kar Yan", "Li Ting"];
const INDIAN_MALE = ["Arjun", "Vignesh", "Pravin", "Harish", "Kishen", "Sharvin", "Deeban", "Navin", "Dinesh", "Logan"];
const INDIAN_FEMALE = ["Kavitha", "Thivya", "Shalini", "Priyanka", "Yamini", "Divya"];
const INDIAN_FATHER = ["Subramaniam", "Murugan", "Raju", "Ganesan", "Maniam", "Nadarajan", "Arumugam", "Chandran", "Krishnan", "Selvaraj"];
const IBAN_MALE = ["Jeffery", "Nelson", "Joel", "Brandon", "Ricky", "Alvin", "Dexter", "Kelvin"];
const IBAN_FEMALE = ["Melissa", "Clarissa", "Fiona", "Stephanie", "Jacinta"];
const IBAN_FATHER = ["Ngalai", "Ugak", "Bundan", "Jelani", "Jimbun", "Lasah", "Unggat", "Sumping"];

export function makeName(pick: Pick, gender: Gender): string {
  const one = (names: readonly string[]): string => names[pick(0, names.length - 1)];
  const male = gender === "MALE";
  const group = pick(1, 100);
  if (group <= 68) return `${one(male ? MALAY_MALE : MALAY_FEMALE)} ${male ? "bin" : "binti"} ${one(MALAY_FATHER)}`;
  if (group <= 83) return `${one(CHINESE_SURNAME)} ${one(male ? CHINESE_MALE : CHINESE_FEMALE)}`;
  if (group <= 92) return `${one(male ? INDIAN_MALE : INDIAN_FEMALE)} ${male ? "a/l" : "a/p"} ${one(INDIAN_FATHER)}`;
  return `${one(male ? IBAN_MALE : IBAN_FEMALE)} anak ${one(IBAN_FATHER)}`;
}

/** FNV-1a with a final mix, so similar keys give unrelated seeds. */
function hashSeed(key: string): number {
  let hash = 2166136261;
  for (const character of key) hash = Math.imul(hash ^ character.charCodeAt(0), 16777619);
  hash = Math.imul(hash ^ (hash >>> 16), 2246822507);
  hash = Math.imul(hash ^ (hash >>> 13), 3266489909);
  return (hash ^ (hash >>> 16)) >>> 0;
}

/** Percentage of the generated applicants who fail each stage. */
const FAIL_PERCENT: Record<Stage, number> = { VERIFICATION: 4, APTITUDE: 9, MEDICAL: 6, PHYSICAL: 8, INTERVIEW: 6 };

/** Input for enterStageResult, seeded by order number and stage so results do not depend on fill order. */
export function makeResult(application: { id: string; orderNo: number; gender: Gender }, stage: Stage) {
  const pick = makePick(hashSeed(`${application.orderNo}:${stage}`));
  const fail = pick(1, 100) <= FAIL_PERCENT[stage];
  const female = application.gender === "FEMALE";
  const applicationId = application.id;
  switch (stage) {
    case "VERIFICATION":
      return {
        applicationId,
        stage,
        outcome: fail ? "FAILED" : "PASSED",
        remark: fail ? "Academic certificate does not match the education stated." : null,
      };
    case "APTITUDE":
      return { applicationId, stage, score: fail ? pick(30, 48) : pick(52, 92) };
    case "MEDICAL": {
      const heightCm = female ? pick(157, 170) : pick(163, 184);
      return {
        applicationId,
        stage,
        heightCm,
        weightKg: Math.round((pick(195, 255) / 10) * (heightCm / 100) ** 2 * 10) / 10,
        fitForService: !fail,
        doctorNote: fail ? "Visual acuity below the standard required for service." : null,
      };
    }
    case "PHYSICAL": {
      if (fail) {
        return female
          ? { applicationId, stage, runSeconds: pick(930, 990), pushUps: pick(10, 14), sitUps: pick(18, 24) }
          : { applicationId, stage, runSeconds: pick(810, 870), pushUps: pick(20, 28), sitUps: pick(22, 28) };
      }
      return female
        ? { applicationId, stage, runSeconds: pick(780, 890), pushUps: pick(16, 26), sitUps: pick(26, 40) }
        : { applicationId, stage, runSeconds: pick(650, 770), pushUps: pick(31, 52), sitUps: pick(31, 50) };
    }
    case "INTERVIEW":
      return { applicationId, stage, score: fail ? pick(35, 48) : pick(55, 90), outcome: fail ? "FAILED" : "PASSED" };
  }
}
