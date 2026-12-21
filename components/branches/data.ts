// One source for the three services, shared by the landing cards and the /branches page.
// Descriptions, roles and facts are placeholder wording: replace with approved ATM copy.
export type TrackName = "Officer" | "Enlistment" | "Specialist";

// Icon key, mapped to a lucide icon in RoleAreas
export type RoleIcon =
  | "shield"
  | "radio"
  | "wrench"
  | "heart"
  | "crosshair"
  | "plane"
  | "anchor"
  | "radar"
  | "compass"
  | "cog"
  | "waves"
  | "truck";

export interface BranchInfo {
  slug: "army" | "navy" | "air-force";
  // Short label used in cards and menus
  name: string;
  // Official abbreviation shown next to the name
  abbr: string;
  // The service's full Malay name, which the abbreviation stands for
  malayName: string;
  tagline: string;
  // One short blurb for the landing card
  summary: string;
  description: string;
  roles: string[];
  tracks: TrackName[];
  domain: string;
  where: string;
  image: string;
  alt: string;
  // Keeps the subject in frame when the photo is cropped
  position: string;
  // Single-branch page content
  heroImage: string;
  heroAlt: string;
  heroPosition: string;
  overview: string;
  roleAreas: { title: string; text: string; icon: RoleIcon; image: string; position?: string }[];
  // Image card beside the overview text
  overviewImage: string;
  overviewAlt: string;
  overviewPosition?: string;
  // What each track means in this branch
  trackNotes: Record<TrackName, string>;
  pathway: { title: string; text: string }[];
  pathwayImage: string;
  pathwayAlt: string;
  // Branch emblem (transparent PNG in /public) with its real pixel size so the aspect ratio is kept
  logo: { src: string; width: number; height: number };
  // Branch colour and the text colour that sits on it
  accent: string;
  onAccent: string;
}

export const BRANCHES: BranchInfo[] = [
  {
    slug: "army",
    name: "Army",
    abbr: "TDM",
    malayName: "Tentera Darat Malaysia",
    tagline: "The nation's land force",
    summary:
      "The nation's land force. Train for operations in every terrain and build discipline, leadership and brotherhood.",
    description:
      "The Malaysian Army defends the country on land, from jungle and highland to the urban fringe. You train as part of a team and learn skills that carry over to civilian life.",
    roles: [
      "Infantry and combat arms",
      "Intelligence and signals",
      "Engineers and logistics",
      "Medical and support",
    ],
    tracks: ["Officer", "Enlistment", "Specialist"],
    domain: "Land",
    where: "Camps and field units across Peninsular and East Malaysia",
    image: "/hero/army-artillery.jpg",
    alt: "Malaysian Army artillery crew in the field",
    position: "50% 40%",
    overviewImage: "/branches/army/overview.jpg",
    overviewAlt:
      "Malaysian Army women soldiers in desert uniform and blue berets marching in a parade",
    overviewPosition: "50% 40%",
    heroImage: "/hero/army-radio.jpg",
    heroAlt: "Malaysian Army soldier in camouflage face paint speaking on a radio",
    heroPosition: "50% 35%",
    overview:
      "The Malaysian Army is the nation's land force. From the jungles of Borneo to the highlands of the peninsula, soldiers train to protect the country and to help when disaster strikes. You join a team, learn a trade and take on responsibility early.",
    roleAreas: [
      {
        title: "Infantry and combat arms",
        text: "Lead and fight on the ground as part of a close team.",
        icon: "shield",
        image: "/branches/army/infantry.jpg",
        position: "50% 35%",
      },
      {
        title: "Artillery and armour",
        text: "Operate the guns and vehicles that support the front line.",
        icon: "crosshair",
        image: "/hero/army-artillery.jpg",
        position: "50% 40%",
      },
      {
        title: "Intelligence and signals",
        text: "Gather information and keep every unit connected.",
        icon: "radio",
        image: "/branches/army/intelligence.jpg",
        position: "50% 40%",
      },
      {
        title: "Engineers and logistics",
        text: "Build, repair and move what the force needs to operate.",
        icon: "wrench",
        image: "/branches/army/engineers.jpg",
        position: "50% 90%",
      },
      {
        title: "Transport and supply",
        text: "Keep people, equipment and supplies moving across terrain.",
        icon: "truck",
        image: "/branches/army/transport.jpg",
        position: "50% 55%",
      },
      {
        title: "Medical and support",
        text: "Care for soldiers and communities, in camp and in the field.",
        icon: "heart",
        image: "/hero/benefits.jpg",
        position: "50% 50%",
      },
    ],
    trackNotes: {
      Officer:
        "Train at an officer academy, then lead a platoon and grow into command and staff roles.",
      Enlistment:
        "Join as a soldier, learn a trade and rise through the ranks with hands-on training.",
      Specialist:
        "Bring a professional skill, such as medicine, engineering or IT, into a role the Army needs.",
    },
    pathway: [
      {
        title: "Basic training",
        text: "Build fitness, discipline and core soldiering skills alongside your intake.",
      },
      {
        title: "Trade or branch school",
        text: "Learn the specialist skills for your corps, unit or role.",
      },
      {
        title: "First posting",
        text: "Join a unit, put your training to work and keep developing from there.",
      },
    ],
    pathwayImage: "/hero/army-jungle.jpg",
    pathwayAlt: "Malaysian Army soldiers during jungle training",
    logo: { src: "/TDM_Logo.png", width: 225, height: 225 },
    accent: "var(--branch-army)",
    onAccent: "var(--on-dark)",
  },
  {
    slug: "navy",
    name: "Navy",
    abbr: "TLDM",
    malayName: "Tentera Laut Diraja Malaysia",
    tagline: "Guarding Malaysia's waters",
    summary:
      "Guard Malaysia's waters aboard modern ships. From the bridge to the engine room, serve at sea with the Royal Malaysian Navy.",
    description:
      "The Royal Malaysian Navy protects our seas, coastline and shipping lanes. Serve aboard ships and at naval bases, in roles that range from the bridge to the engine room.",
    roles: [
      "Seamanship and navigation",
      "Marine engineering",
      "Combat systems and weapons",
      "Hydrography and diving",
    ],
    tracks: ["Officer", "Enlistment", "Specialist"],
    domain: "Sea",
    where: "Ships and naval bases along the coast and in the South China Sea",
    image: "/hero/navy.jpg",
    alt: "Royal Malaysian Navy sailors aboard a ship",
    position: "50% 50%",
    overviewImage: "/branches/navy/kd-lekir.jpg",
    overviewAlt: "Royal Malaysian Navy corvette KD Lekir entering harbour",
    overviewPosition: "50% 50%",
    heroImage: "/hero/navy.jpg",
    heroAlt: "Royal Malaysian Navy sailors aboard a ship",
    heroPosition: "50% 40%",
    overview:
      "The Royal Malaysian Navy guards Malaysia's seas, coastline and shipping lanes. You serve aboard ships and at naval bases, in roles that range from the bridge to the engine room.",
    roleAreas: [
      {
        title: "Seamanship and navigation",
        text: "Steer, plot a course and keep a ship safe at sea.",
        icon: "compass",
        image: "/branches/navy/bridge-officer.jpg",
        position: "50% 20%",
      },
      {
        title: "Marine engineering",
        text: "Keep engines and ship systems running.",
        icon: "cog",
        image: "/branches/navy/thermal-imager.jpg",
        position: "60% 30%",
      },
      {
        title: "Combat systems and weapons",
        text: "Operate and maintain the ship's sensors and weapons.",
        icon: "radar",
        image: "/branches/navy/warfare-officer.jpg",
        position: "25% 30%",
      },
      {
        title: "Hydrography and diving",
        text: "Survey the seabed and work beneath the surface.",
        icon: "waves",
        image: "/branches/navy/diver.jpg",
        position: "8% 40%",
      },
      {
        title: "Naval aviation",
        text: "Launch, recover and support helicopters at sea.",
        icon: "plane",
        image: "/branches/navy/super-lynx.jpg",
        position: "50% 40%",
      },
      {
        title: "Medical and support",
        text: "Care for the crew and keep the ship supplied.",
        icon: "heart",
        image: "/branches/navy/medics.jpg",
        position: "55% 40%",
      },
    ],
    trackNotes: {
      Officer: "Train as a naval officer, then lead a division aboard ship and grow into command.",
      Enlistment: "Join as a sailor, learn a trade and advance through the ranks.",
      Specialist: "Bring a professional skill into a role the Navy needs.",
    },
    pathway: [
      {
        title: "Basic training",
        text: "Build fitness, discipline and core naval skills with your intake.",
      },
      {
        title: "Trade school",
        text: "Learn the skills for your branch, from the bridge to the engine room.",
      },
      { title: "First ship or base", text: "Join the fleet or a shore base and keep developing." },
    ],
    pathwayImage: "/branches/navy/instructor.jpg",
    pathwayAlt: "Royal Malaysian Navy clearance diver pointing at a whiteboard while giving instruction",
    logo: { src: "/TLDM_Logo.png", width: 417, height: 598 },
    accent: "var(--branch-navy)",
    onAccent: "var(--on-dark)",
  },
  {
    slug: "air-force",
    name: "Air Force",
    abbr: "TUDM",
    malayName: "Tentera Udara Diraja Malaysia",
    tagline: "Protecting our airspace",
    summary:
      "Protect our airspace and answer the call in a crisis. Fly, maintain and support the aircraft of the Royal Malaysian Air Force.",
    description:
      "The Royal Malaysian Air Force protects Malaysian airspace and responds in a crisis. Fly the aircraft, or keep them flying as an engineer, technician or controller.",
    roles: [
      "Pilots and aircrew",
      "Aircraft engineering",
      "Air traffic and radar control",
      "Ground defence and support",
    ],
    tracks: ["Officer", "Enlistment", "Specialist"],
    domain: "Air",
    where: "Air bases across Peninsular and East Malaysia",
    image: "/hero/su30mkm.jpg",
    alt: "Royal Malaysian Air Force Su-30MKM fighter refuelling in flight above the clouds",
    position: "50% 50%",
    overviewImage: "/branches/air-force/mig-29-formation.jpg",
    overviewAlt: "Four Royal Malaysian Air Force MiG-29 fighters flying in formation",
    overviewPosition: "50% 50%",
    heroImage: "/hero/airforce.jpg",
    heroAlt: "Royal Malaysian Air Force helicopter above misty hills",
    heroPosition: "50% 50%",
    overview:
      "The Royal Malaysian Air Force protects Malaysian airspace and answers the call in a crisis. Fly the aircraft, or keep them flying as an engineer, technician or controller.",
    roleAreas: [
      {
        title: "Pilots and aircrew",
        text: "Fly the aircraft that protect our skies.",
        icon: "plane",
        image: "/hero/su30mkm.jpg",
        position: "50% 50%",
      },
      {
        title: "Aircraft engineering",
        text: "Maintain and repair advanced aircraft and engines.",
        icon: "wrench",
        image: "/branches/air-force/hornet.jpg",
        position: "45% 40%",
      },
      {
        title: "Air traffic and radar control",
        text: "Track and direct every movement in our airspace.",
        icon: "radar",
        image: "/branches/air-force/butterworth.jpg",
        position: "45% 0%",
      },
      {
        title: "Ground defence and support",
        text: "Secure air bases and keep operations running.",
        icon: "shield",
        image: "/branches/air-force/paskau.jpg",
        position: "65% 40%",
      },
      {
        title: "Air transport and logistics",
        text: "Load, move and deliver people and cargo by air.",
        icon: "truck",
        image: "/branches/air-force/loadmaster.jpg",
        position: "35% 50%",
      },
      {
        title: "Search and rescue",
        text: "Reach and recover people in danger, by air.",
        icon: "heart",
        image: "/branches/air-force/winch-rescue.jpg",
        position: "40% 60%",
      },
    ],
    trackNotes: {
      Officer:
        "Train as an officer, whether on the flight line or in the control room, and grow into command.",
      Enlistment: "Join as an airman or airwoman, learn a trade and advance through the ranks.",
      Specialist: "Bring engineering or technical skills into a role the Air Force needs.",
    },
    pathway: [
      {
        title: "Basic training",
        text: "Build fitness, discipline and core airman skills with your intake.",
      },
      {
        title: "Trade or flying school",
        text: "Learn the skills for your role, on the ground or in the air.",
      },
      { title: "First posting", text: "Join an air base or squadron and keep developing." },
    ],
    pathwayImage: "/branches/air-force/map-planning.jpg",
    pathwayAlt: "Royal Malaysian Air Force crew member working inside a Nuri helicopter",
    logo: { src: "/TUDM_Logo.png", width: 490, height: 509 },
    accent: "var(--branch-air)",
    onAccent: "var(--on-light)",
  },
];
