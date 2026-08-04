// One source for the people stories, shared by the home page, branch pages, /life-in-atm and the stories page.

export interface Story {
  slug: string;
  branch: "army" | "navy" | "air-force";
  name: string;
  role: string;
  image: string;
  alt: string;
  // Keeps the subject in frame when the photo is cropped to the card
  position: string;
  // Only the featured story has a quote
  quote?: string;
}

// Placeholder people and quote: stand-in public-domain photos, replace with real personnel and their own words
export const FEATURED: Story = {
  slug: "aisyah",
  branch: "army",
  name: "Aisyah",
  role: "Army Intelligence Officer",
  image: "/stories/army.jpg",
  alt: "Two Malaysian Army women soldiers in uniform standing at a base",
  position: "50% 30%",
  quote: "I came in wanting a job that mattered. Every day, the work I do helps keep people safe.",
};

export const OTHERS: Story[] = [
  {
    slug: "kamarudin",
    branch: "air-force",
    name: "Kamarudin",
    role: "Air Force Navigator",
    image: "/stories/airforce.jpg",
    alt: "A Royal Malaysian Air Force airman in a flight suit marking a chart",
    position: "50% 30%",
  },
  {
    slug: "hafiz",
    branch: "navy",
    name: "Hafiz",
    role: "Navy Officer",
    image: "/stories/navy.jpg",
    alt: "Royal Malaysian Navy officers in white uniforms walking across a carrier flight deck",
    position: "40% 50%",
  },
  {
    slug: "nurul",
    branch: "army",
    name: "Nurul",
    role: "Army Medical Assistant",
    image: "/stories/medical.jpg",
    alt: "Malaysian Army personnel attending a medical training class",
    position: "50% 50%",
  },
];

// Extra stories that only appear on branch pages (the home page shows the four above)
export const BRANCH_ONLY: Story[] = [
  {
    slug: "faiz",
    branch: "army",
    name: "Faiz",
    role: "Army Signals Operator",
    image: "/hero/army-radio.jpg",
    alt: "Malaysian Army soldier in camouflage face paint speaking on a radio",
    position: "50% 35%",
  },
  {
    slug: "hakim",
    branch: "army",
    name: "Hakim",
    role: "Army Artillery Gunner",
    image: "/hero/army-artillery.jpg",
    alt: "Malaysian Army artillery crew in the field",
    position: "50% 40%",
  },
  {
    slug: "danial",
    branch: "navy",
    name: "Danial",
    role: "Navy Seaman",
    image: "/stories/navy-danial.jpg",
    alt: "A sailor standing bridge watch aboard a navy ship",
    position: "50% 35%",
  },
  {
    slug: "zul",
    branch: "navy",
    name: "Zul",
    role: "Navy Clearance Diver",
    image: "/stories/navy-zul.jpg",
    alt: "A navy clearance diver preparing to dive from a boat",
    position: "50% 40%",
  },
  {
    slug: "lina",
    branch: "navy",
    name: "Lina",
    role: "Navy Medical Assistant",
    image: "/stories/navy-lina.jpg",
    alt: "A navy corpsman fitting a sailor with a splint",
    position: "50% 40%",
  },
  {
    slug: "nadia",
    branch: "air-force",
    name: "Nadia",
    role: "Air Force Pilot",
    image: "/stories/af-nadia.jpg",
    alt: "A fighter pilot in the cockpit of her jet",
    position: "50% 40%",
  },
  {
    slug: "aziz",
    branch: "air-force",
    name: "Aziz",
    role: "Air Force Aircraft Technician",
    image: "/stories/af-aziz.jpg",
    alt: "An airman wearing a headset working beneath a fighter jet",
    position: "50% 40%",
  },
  {
    slug: "farah",
    branch: "air-force",
    name: "Farah",
    role: "Air Traffic Controller",
    image: "/stories/af-farah.jpg",
    alt: "An air traffic controller looking out from the control tower",
    position: "50% 35%",
  },
];

// Every story, the featured one first
export const STORIES: Story[] = [FEATURED, ...OTHERS, ...BRANCH_ONLY];
