import type { BranchInfo } from "../branches/data";

// Rank ladders per branch and track, junior to senior, plus an optional salary per rank.
// DRAFT: the rank names are from the general Malaysian Armed Forces structure and must be verified by ATM; generic
// "Entry rating" style labels stand in where the exact names are not confirmed. Salaries are NOT filled in: until ATM
// supplies them (type them into the salary field below), every cell shows "To be confirmed by ATM".
export type PayTrack = "officer" | "enlistment";

export interface PayRank {
  // Rank as shown, in English
  rank: string;
  // Official local (Malay) name, where known
  local?: string;
  // Salary text exactly as ATM supplies it, for example a range or grade. Leave undefined until confirmed.
  salary?: string;
}

type Slug = BranchInfo["slug"];

// [English rank, local name] pairs; an empty local name means none is shown
const ranks = (items: [string, string][]): PayRank[] =>
  items.map(([rank, local]) => (local ? { rank, local } : { rank }));

export const PAY_SCALE: Record<Slug, Record<PayTrack, PayRank[]>> = {
  army: {
    officer: ranks([
      ["Second Lieutenant", "Leftenan Muda"],
      ["Lieutenant", "Leftenan"],
      ["Captain", "Kapten"],
      ["Major", "Mejar"],
      ["Lieutenant Colonel", "Leftenan Kolonel"],
      ["Colonel", "Kolonel"],
      ["Brigadier General", "Brigedier Jeneral"],
      ["Major General", "Mejar Jeneral"],
      ["Lieutenant General", "Leftenan Jeneral"],
      ["General", "Jeneral"],
    ]),
    enlistment: ranks([
      ["Private", "Prebet"],
      ["Lance Corporal", "Lans Koperal"],
      ["Corporal", "Koperal"],
      ["Sergeant", "Sarjan"],
      ["Staff Sergeant", "Staf Sarjan"],
      ["Warrant Officer II", "Pegawai Waran II"],
      ["Warrant Officer I", "Pegawai Waran I"],
    ]),
  },
  navy: {
    officer: [
      { rank: "Sub-Lieutenant", local: "Leftenan Muda" },
      { rank: "Lieutenant", local: "Leftenan" },
      { rank: "Lieutenant Commander", local: "Leftenan Komander" },
      { rank: "Commander", local: "Komander" },
      { rank: "Captain", local: "Kapten" },
      { rank: "Senior officer ranks (Commodore to Admiral)" },
    ],
    // Exact rating names not confirmed: generic labels until ATM supplies the list
    enlistment: [
      { rank: "Entry rating" },
      { rank: "Junior rating" },
      { rank: "Senior rating" },
      { rank: "Petty officer" },
      { rank: "Warrant officer" },
    ],
  },
  "air-force": {
    officer: ranks([
      ["Pilot Officer", "Leftenan Muda"],
      ["Flying Officer", "Leftenan"],
      ["Flight Lieutenant", "Kapten"],
      ["Squadron Leader", "Mejar"],
      ["Wing Commander", "Leftenan Kolonel"],
      ["Group Captain", "Kolonel"],
      ["Senior officer ranks (Air Commodore to Air Chief Marshal)", ""],
    ]),
    enlistment: ranks([
      ["Private", "Prebet"],
      ["Lance Corporal", "Lans Koperal"],
      ["Corporal", "Koperal"],
      ["Sergeant", "Sarjan"],
      ["Staff Sergeant", "Staf Sarjan"],
      ["Warrant Officer II", "Pegawai Waran II"],
      ["Warrant Officer I", "Pegawai Waran I"],
    ]),
  },
};
