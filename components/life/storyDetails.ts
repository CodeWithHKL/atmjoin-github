// The text of each story's own page (/life-in-atm/stories/[slug]). Placeholder content, like the people in
// stories.ts: invented people and words, written to show what a real story page would hold. Replace with real
// personnel and their own words. It avoids facts about ATM's real training and rules, which are not confirmed.

export interface StoryDetail {
  /** One line in their own words, shown large in the hero. */
  quote: string;
  whyIJoined: string[];
  myWork: string[];
  advice: string;
}

export const STORY_SAMPLE_NOTICE =
  "Sample story. The person, their words and the photo are placeholders written for this student project. The photo is a stand-in and does not show the person named.";

export const STORY_DETAILS: Record<string, StoryDetail> = {
  ariana: {
    quote:
      "I came in wanting a job that mattered. Every day, the work I do helps keep people safe.",
    whyIJoined: [
      "I studied international relations and assumed I would end up in an office reading reports about places I would never see. A lecturer suggested I look at the Army instead, and the idea stuck.",
      "What decided it for me was the chance to do work where the result is real: a decision made on the ground because of something my team found.",
    ],
    myWork: [
      "My job is to turn a lot of scattered information into a clear picture a commander can act on. Some days that means long hours with maps and reports; other days I am briefing a room full of people who need an answer now.",
      "I lead a small team. The part I enjoy most is teaching the newer members to question their first answer before they hand it on.",
    ],
    advice:
      "Read widely and get comfortable saying what you think out loud. Analysis is only useful if you can explain it clearly to someone in a hurry.",
  },
  kamarudin: {
    quote: "Up there, the plan only works if every number on my chart is right.",
    whyIJoined: [
      "I grew up near an air base and spent my school holidays watching aircraft come in. I was better at maths than at anything else, and navigation was where the two came together.",
    ],
    myWork: [
      "Before a flight I plan the route, the fuel, the timings and what we do if the weather turns. In the air I keep the crew on that plan and change it when we have to.",
      "Most of the work happens before take-off. A calm flight usually means the planning was done properly on the ground.",
    ],
    advice:
      "Keep your maths sharp and learn to stay calm when something changes at the last minute. Both matter more than you expect.",
  },
  khairul: {
    quote: "A ship is a small town at sea, and everyone in it depends on everyone else.",
    whyIJoined: [
      "I wanted a career that would take me further than my home state. The Navy offered that, and a sense of responsibility I had not found anywhere else.",
    ],
    myWork: [
      "As an officer on board, I am responsible for a department and the people in it. A normal day mixes watches on the bridge, training drills and a fair amount of paperwork.",
      "The hardest part of the job is also the best part: leading people who are often more experienced than you, and earning their trust.",
    ],
    advice:
      "Listen to the senior sailors. They have seen most problems before, and they will teach you if you show you want to learn.",
  },
  marina: {
    quote: "When someone is hurt, the first few minutes count. I want to be ready for them.",
    whyIJoined: [
      "I always wanted to work in health care, but I also wanted something more active than a hospital ward. Training as a medical assistant in the Army gave me both.",
    ],
    myWork: [
      "I support the medical team in camp and in the field: first aid, health checks, keeping records and making sure our supplies are ready before an exercise begins.",
      "In the field, my job is to treat injuries quickly and get people safely to the next level of care.",
    ],
    advice:
      "Stay fit and stay calm. Patients take their cue from you, so if you are steady, they feel safer.",
  },
  "ryu-tao": {
    quote:
      "My patients are the people who look after everyone else. I make sure they can keep going.",
    whyIJoined: [
      "I always knew I wanted to be a doctor, but after medical school I did not want to spend my whole career in one hospital. The Army offered medicine with a purpose, and a chance to work wherever people needed me.",
      "My father served, and I grew up seeing how much soldiers rely on each other. Looking after them felt like the right way to serve too.",
    ],
    myWork: [
      "In camp I run clinics, carry out health checks and help keep the unit fit to deploy. In the field I work from a field medical tent, treating whatever comes in and deciding who needs to move to a hospital.",
      "I also lead and train the medical assistants in my team. The more they can do confidently on their own, the safer everyone is when we are spread out.",
    ],
    advice:
      "Finish your studies well and keep yourself fit. A military doctor still has to march, carry kit and think clearly when tired.",
  },
  hakim: {
    quote: "Our team only hits the target when every person does their part, every time.",
    whyIJoined: [
      "I joined for the teamwork. I played football at school, and the artillery felt like the closest thing to being part of a good team.",
    ],
    myWork: [
      "I am part of a gun crew. We move, set up and fire the gun as one team, and we drill until every step is automatic and safe.",
      "It is hard physical work, often in heat and rain, but the pride when the whole crew gets it right is hard to beat.",
    ],
    advice:
      "Build your fitness before you apply, and get used to working with others. In a crew, being reliable matters more than being the strongest.",
  },
  ilham: {
    quote: "Standing watch at night, you realise how much the ship trusts you.",
    whyIJoined: [
      "I come from a fishing family, so the sea was always part of my life. The Navy let me stay close to it and learn far more than I could at home.",
    ],
    myWork: [
      "As a seaman I help run the ship day to day: standing watch, handling ropes when we come alongside, keeping equipment in order and taking part in drills.",
      "Every sailor learns the basics of firefighting and damage control, because at sea there is no one else to call.",
    ],
    advice:
      "Learn to swim well before you apply, and be ready to live in close quarters with your shipmates. Good habits make life on board easier for everyone.",
  },
  zul: {
    quote: "Under the water it is quiet, but your mind has to be working the whole time.",
    whyIJoined: [
      "I was a strong swimmer and loved the water. Diving looked like the most demanding job the Navy had, and I wanted to find out if I could do it.",
    ],
    myWork: [
      "Clearance divers work underwater on tasks such as searching, inspecting hulls and dealing with hazards. Every dive is planned carefully and done in pairs or teams.",
      "The training is tough, and staying in shape is part of the job for as long as you dive.",
    ],
    advice:
      "Take your swimming and fitness seriously, and learn to keep a clear head under pressure. Panic is the real danger underwater.",
  },
  nur: {
    quote: "At sea, the nearest hospital can be days away. That makes our team important.",
    whyIJoined: [
      "I trained in health care and wanted to use it somewhere I would be truly needed. A ship at sea is about as needed as it gets.",
    ],
    myWork: [
      "I look after the health of the crew on board: daily sick parades, first aid, keeping medical stores ready and teaching first aid to others.",
      "When something serious happens, I stabilise the patient and work with the doctors ashore by radio until we can get them help.",
    ],
    advice:
      "Get a solid grounding in first aid and be ready to make decisions on your own. At sea, you are often the most medically trained person around.",
  },
  farah: {
    quote: "The first time I flew solo, I knew I had found the right job.",
    whyIJoined: [
      "I wanted to fly from the time I was small, and I never let anyone talk me out of it. Studying hard and staying fit through university got me to the selection stage.",
    ],
    myWork: [
      "Most of my time is spent preparing: briefings, studying procedures and training in the simulator. The flying is the reward for all of that work.",
      "A flight is a team effort. Technicians, controllers and planners all have to get their part right before I can take off.",
    ],
    advice:
      "Start early on your fitness and your studies, and be patient. Pilot training is long, and steady progress beats a fast start.",
  },
  ahmad: {
    quote: "Every aircraft that takes off safely has my team's work in it.",
    whyIJoined: [
      "I trained as a technician after school and wanted to work on something bigger than cars. Aircraft were the obvious next step.",
    ],
    myWork: [
      "I inspect, service and repair aircraft systems, following detailed procedures and checking every step. Nothing is signed off until it is right.",
      "The work runs on shifts, and the team often works late to get an aircraft ready on time without cutting corners.",
    ],
    advice:
      "Be patient and precise. In this job, a careful technician is worth more than a fast one.",
  },
  "mei-xia": {
    quote: "From the tower, I can see the whole picture. Keeping it safe is my job.",
    whyIJoined: [
      "I liked jobs where you have to think fast and keep many things in your head at once. A friend took me to see a control tower, and I knew right away.",
    ],
    myWork: [
      "I guide aircraft on the ground and in the air around the base, giving clearances and keeping them safely apart. I also coordinate with civilian controllers when our traffic crosses theirs.",
      "It is a job of short, intense periods followed by quieter ones, and you need to stay alert through both.",
    ],
    advice:
      "Practise clear, short communication, and learn to stay calm when it gets busy. Controllers are trusted because they never sound rushed.",
  },
};
