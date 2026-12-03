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

// Placeholder people and quote: AI-generated portraits, replace with real personnel and their own words
export const FEATURED: Story = {
  slug: "ariana",
  branch: "army",
  name: "Ariana",
  role: "Army Intelligence Officer",
  image: "/stories/army-ariana.jpg",
  alt: "A Malaysian Army woman soldier in a beret and camouflage uniform standing outdoors",
  position: "50% 25%",
  quote: "I came in wanting a job that mattered. Every day, the work I do helps keep people safe.",
};

export const OTHERS: Story[] = [
  {
    slug: "kamarudin",
    branch: "air-force",
    name: "Kamarudin",
    role: "Air Force Navigator",
    image: "/stories/af-kamarudin.jpg",
    alt: "A Royal Malaysian Air Force airman in a flight suit holding his helmet in front of a fighter jet",
    position: "50% 25%",
  },
  {
    slug: "khairul",
    branch: "navy",
    name: "Khairul",
    role: "Navy Officer",
    image: "/stories/navy-khairul-whites.jpg",
    alt: "A Royal Malaysian Navy officer in white ceremonial uniform with medals and gold aiguillette",
    position: "50% 25%",
  },
  {
    slug: "marina",
    branch: "army",
    name: "Marina",
    role: "Army Medical Assistant",
    image: "/stories/army-marina.jpg",
    alt: "A Malaysian Army medical assistant with a stethoscope in a field medical tent",
    position: "50% 25%",
  },
];

// Extra stories that only appear on branch pages (the home page shows the four above)
export const BRANCH_ONLY: Story[] = [
  {
    slug: "ryu-tao",
    branch: "army",
    name: "Ryu Tao",
    role: "Army Doctor",
    image: "/stories/army-ryu-tao.jpg",
    alt: "An Army doctor in camouflage uniform with a stethoscope and clipboard in a field medical tent",
    position: "50% 30%",
  },
  {
    slug: "hakim",
    branch: "army",
    name: "Hakim",
    role: "Army Artillery Gunner",
    image: "/stories/army-hakim.jpg",
    alt: "A soldier in camouflage and load-bearing gear standing at a field camp",
    position: "50% 25%",
  },
  {
    slug: "ilham",
    branch: "navy",
    name: "Ilham",
    role: "Navy Seaman",
    image: "/stories/navy-ilham.jpg",
    alt: "A Royal Malaysian Navy sailor in a beret and digital camouflage uniform",
    position: "50% 25%",
  },
  {
    slug: "zul",
    branch: "navy",
    name: "Zul",
    role: "Navy Clearance Diver",
    image: "/stories/navy-zul-portrait.jpg",
    alt: "A Royal Malaysian Navy diver in a wetsuit and dive gear on the deck of a ship",
    position: "50% 25%",
  },
  {
    slug: "nur",
    branch: "navy",
    name: "Nur",
    role: "Navy Medical Assistant",
    image: "/stories/navy-nur.jpg",
    alt: "A Royal Malaysian Navy woman officer in white dress uniform on the deck of a ship",
    position: "50% 30%",
  },
  {
    slug: "farah",
    branch: "air-force",
    name: "Farah",
    role: "Air Force Pilot",
    image: "/stories/af-farah-pilot.jpg",
    alt: "A Royal Malaysian Air Force pilot in her flight helmet in the cockpit of a fighter jet",
    position: "60% 35%",
  },
  {
    slug: "ahmad",
    branch: "air-force",
    name: "Ahmad",
    role: "Air Force Aircraft Technician",
    image: "/stories/af-ahmad.jpg",
    alt: "A Royal Malaysian Air Force technician with a tool beside a fighter jet in a hangar",
    position: "65% 35%",
  },
  {
    slug: "mei-xia",
    branch: "air-force",
    name: "Mei Xia",
    role: "Air Traffic Controller",
    image: "/stories/af-mei-xia.jpg",
    alt: "An air traffic controller wearing a headset at her console in the control tower",
    position: "65% 45%",
  },
];

// Every story, the featured one first
export const STORIES: Story[] = [FEATURED, ...OTHERS, ...BRANCH_ONLY];
