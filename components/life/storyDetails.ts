import type { Track } from "@/components/careers/tracks";

// The text of each story's own page (/life-in-atm/stories/[slug]). Placeholder content, like the people in
// stories.ts: invented people and words, written to show what a real story page would hold. Replace with real
// personnel and their own words. It avoids facts about ATM's real training, units, bases, ships, ranks and rules,
// which are not confirmed; the selection steps follow this portal's five stages.

export interface StoryFacts {
  track: Track["id"];
  yearsServed: number;
}

export interface StoryDay {
  /** 24-hour time, "0600". */
  time: string;
  activity: string;
}

export interface StoryDetail {
  /** One line in their own words, shown large in the hero. */
  quote: string;
  facts: StoryFacts;
  whyIJoined: string[];
  gettingIn: string[];
  myWork: string[];
  /** A typical working day, in time order. */
  day: StoryDay[];
  hardestMoment: string;
  bestMoment: string;
  outsideWork: string[];
  whatsNext: string;
  advice: string;
  /**
   * A second photo of them at work. Until the owner supplies it the page shows an empty frame. The photos come in
   * mixed shapes and the frame is 16:10, so `position` (CSS object-position) keeps the person in the crop. The
   * caption gives the scene's context and is written to differ from the alt text, so screen readers do not hear the
   * same sentence twice. `zoom` enlarges a photo whose subject stands small in the scene, scaling from `position`.
   */
  workImage?: { src: string; alt: string; position: string; zoom?: number; caption: string };
}

export const STORY_DETAILS: Record<string, StoryDetail> = {
  ariana: {
    quote:
      "I came in wanting a job that mattered. Every day, the work I do helps keep people safe.",
    facts: { track: "officer", yearsServed: 6 },
    whyIJoined: [
      "I grew up in Ipoh, the eldest of three. My mother taught geography, so our dining table was always covered in atlases and newspapers. I studied international relations at university and assumed I would end up in an office somewhere, writing reports about places I would never see.",
      "In my final year a lecturer asked me, quite bluntly, whether I wanted to write about decisions or be in the room when they were made. I went home and read everything I could find about the Army. My parents were surprised. My younger brother thought it was the coolest thing I had ever done.",
      "What decided it for me was the idea that my work would have a result you could point to: a plan that changed, or a patrol that came home safely, because of something my team noticed.",
    ],
    gettingIn: [
      "I applied through an officer intake a few months after graduating. The documents check was the easy part. The aptitude test was harder than I expected, mostly because of the time pressure. I had prepared for the physical test for months, running around the lake near my house every evening, and I still finished it with my lungs on fire.",
      "The interview was the stage I worried about most, and it turned out to be the one I enjoyed. They asked why I wanted to serve, and I told them about that question from my lecturer. When the offer came, I accepted it the same evening.",
    ],
    myWork: [
      "My job is to take a lot of scattered information and turn it into a clear picture that a commander can act on. Some days that means hours with maps, reports and a very large mug of coffee. Other days I am standing in front of a room full of people who need an answer now, not tomorrow.",
      "I lead a small team. Half of them are older than me, and in my first year that made me nervous. Now it is the part I enjoy most. We argue about the evidence, we check each other's thinking, and the briefing that comes out at the end is better than anything one of us would write alone.",
      "The work is mostly quiet. Nobody sees the hundred small checks behind a single slide. But I know they are there, and that is enough.",
    ],
    day: [
      { time: "0600", activity: "Physical training with the unit, usually a run." },
      { time: "0800", activity: "Morning brief: what changed overnight and what the commander needs today." },
      { time: "1000", activity: "Analysis with my team: reports, maps and a lot of questions." },
      { time: "1400", activity: "Coaching session with a junior analyst on writing short, clear summaries." },
      { time: "1630", activity: "Evening update to the commander, then plan tomorrow's priorities." },
    ],
    hardestMoment:
      "During my first big exercise I gave a briefing based on a report that turned out to be wrong. Nobody was hurt, it was only an exercise, but I had to stand up and say I had made a mistake. It was the most embarrassing ten minutes of my career, and it taught me to always ask where information comes from before I trust it.",
    bestMoment:
      "A year later a senior officer told me that the plan for an exercise had changed because of a pattern my team spotted. He did not make a speech about it. He just said, \"Good catch.\" I still think about it.",
    outsideWork: [
      "I read a lot, mostly history and detective novels, which my team says is just more work. On weekends off I drive home to Ipoh for my mother's cooking and a long breakfast at our usual kopitiam.",
      "I also volunteer at a reading programme for secondary school students when my schedule allows. Some of them ask about the Army, and I am always honest: it is hard, and it is worth it.",
    ],
    whatsNext:
      "I want to take on a bigger planning role in the next few years and, one day, teach new intelligence officers. I also want to improve my Mandarin, which I started learning last year and am still terrible at.",
    advice:
      "Read widely and get comfortable saying what you think out loud. Analysis is only useful if you can explain it clearly to someone in a hurry.",
    workImage: { src: "/stories/army-ariana-work.jpg", alt: "Ariana leading a briefing in an operations room, standing beside a table of maps while her team listens.", position: "center 35%", caption: "Ariana briefing her team in the operations room before an exercise." },
  },
  kamarudin: {
    quote: "Up there, the plan only works if every number on my chart is right.",
    facts: { track: "officer", yearsServed: 9 },
    whyIJoined: [
      "I grew up in a small town in Pahang, close enough to an air base that the aircraft flew right over our house. My friends covered their ears. I ran outside. My father ran a motorcycle workshop, and he used to say I would end up either fixing engines or flying above them.",
      "At school I was better at maths than at anything else, and I liked puzzles with one right answer. When I found out that navigators spend their days working out exactly where an aircraft is, where it is going and how much fuel it needs to get there, I knew that was my puzzle.",
      "I finished my degree in mathematics first, partly because my mother insisted. Looking back, she was right. The degree made the training that came later much easier.",
    ],
    gettingIn: [
      "I applied through an officer intake in my final semester. The aptitude test felt familiar, lots of numbers and spatial problems, but the medical stage made me nervous because I had worn glasses as a child. I passed, and I remember sitting in my car afterwards just breathing.",
      "The physical test was my weakest stage. I had spent four years at a desk. I trained for three months before the test, mostly push-ups in my room and early runs before lectures, and scraped through. In the interview they asked me to explain a maths problem to someone who hated maths. I used my father's workshop as the example.",
    ],
    myWork: [
      "Before a flight I plan the route, the fuel, the timings and what we do if the weather turns or something breaks. I check the plan, then I check it again. In the air I keep the crew on that plan and change it when we have to, quickly and calmly.",
      "Most people imagine the flying is the job. Really, most of the work happens before take-off. A calm flight usually means the planning was done properly on the ground. A busy one usually means something changed, and then the planning helps you adapt.",
      "Nine years in, I also help train newer navigators. The first thing I teach them is that it is fine to say \"wait, let me check\". Confidence is not the same as being right.",
    ],
    day: [
      { time: "0630", activity: "Check the weather and any changes to the day's flying programme." },
      { time: "0800", activity: "Mission planning: route, fuel, timings and backup plans." },
      { time: "1000", activity: "Crew brief, then walk out to the aircraft." },
      { time: "1100", activity: "The flight itself, a few hours in the air." },
      { time: "1500", activity: "Debrief with the crew: what went well and what to fix next time." },
    ],
    hardestMoment:
      "Early in my career, the weather closed in on a training flight and our planned landing was no longer possible. I had prepared an alternate, but I had never had to use one for real. My hands were shaking as I read out the new heading. We landed safely, and the captain told me afterwards that he had not noticed my hands at all.",
    bestMoment:
      "The first time I flew over my own town. I asked the pilot if we could take the route that passed over it. My father was standing outside his workshop, looking up, like I used to.",
    outsideWork: [
      "I am married with two young children, so outside work is mostly homework, football practice and trying to keep the house in one piece. On weekends we visit my parents. My son already wants to know how the aircraft stay up.",
      "I also play badminton twice a week with some of the squadron. I am the oldest player and the worst one, but I am the best at keeping score.",
    ],
    whatsNext:
      "I hope to become an instructor full time. Teaching young navigators is the part of the job that makes me proudest, and I would like to do more of it.",
    advice:
      "Keep your maths sharp and learn to stay calm when something changes at the last minute. Both matter more than you expect.",
    workImage: { src: "/stories/af-kamarudin-work.jpg", alt: "Kamarudin in a flight suit and helmet, checking the cockpit displays of a fighter jet.", position: "center 40%", caption: "Kamarudin running through cockpit checks before a training sortie." },
  },
  khairul: {
    quote: "A ship is a small town at sea, and everyone in it depends on everyone else.",
    facts: { track: "officer", yearsServed: 11 },
    whyIJoined: [
      "I am from Kuching. My grandfather was a fisherman on the Sarawak River, and some of my earliest memories are of sitting in his boat at dawn while he told me stories about the sea. I studied mechanical engineering because I liked knowing how things worked, but I could not picture myself in a factory for thirty years.",
      "I wanted a career that would take me further than my home state, and I wanted responsibility early. The Navy offered both. When I told my grandfather, he laughed and said I was finally going to see what was past the river mouth.",
    ],
    gettingIn: [
      "I applied for an officer intake after finishing my degree. I remember the aptitude test well because the room was freezing and I had forgotten a jacket. The medical was straightforward. The physical test was tough, especially the run, but I had played rugby at university, so I was ready for the pain.",
      "The interview panel asked how I would handle a team member who was older and more experienced than me. I gave a confident answer. Eleven years later I can tell you that the real answer took me years to learn.",
    ],
    myWork: [
      "On board I am responsible for a department and the people in it. A normal day mixes watches on the bridge, training drills, maintenance plans and a fair amount of paperwork. People are surprised by the paperwork. A ship runs on checklists, and every one of them matters.",
      "The hardest part of the job is also the best part: leading people who often know more than you. My chief taught me more in my first year than any course did. My job is to make decisions, but a good decision starts by listening.",
      "When we are at sea for weeks, the ship really does become a small town. We eat together, train together and solve problems together. You learn very quickly who you can rely on, and that people will surprise you.",
    ],
    day: [
      { time: "0400", activity: "Morning watch on the bridge, the quietest and most beautiful hours at sea." },
      { time: "0800", activity: "Breakfast, then the daily planning meeting with the department heads." },
      { time: "1000", activity: "Training drill, such as a fire or flooding exercise." },
      { time: "1400", activity: "Maintenance checks and paperwork with my department." },
      { time: "2000", activity: "Rounds of the ship before handing over to the night watch." },
    ],
    hardestMoment:
      "My first time in charge of the bridge on a night watch, the weather turned rough. The ship was rolling, rain was hitting the windows sideways and every radar contact looked suspicious. I followed the procedures exactly, called the captain when I was supposed to, and nothing went wrong. I did not sleep for a long time afterwards, though.",
    bestMoment:
      "Coming home after a long deployment and seeing the families on the jetty. My grandfather had come all the way from Kuching. He was eighty-one and stood the whole time.",
    outsideWork: [
      "When I am ashore I try to stay away from boats completely, which everyone finds funny. I hike, I cook Sarawak laksa for anyone who will eat it, and I am slowly restoring an old motorcycle with my brother-in-law.",
      "Being away from home is the part that takes getting used to. Video calls help. So does coming home with stories.",
    ],
    whatsNext:
      "I hope to command a ship of my own one day. Before that, I want to spend time ashore training new officers, so I can pass on what my chief taught me.",
    advice:
      "Listen to the senior sailors. They have seen most problems before, and they will teach you if you show you want to learn.",
    workImage: { src: "/stories/navy-khairul-whites-work.jpg", alt: "Khairul in white ceremonial uniform speaking at a lectern on the quayside, with personnel in formation and warships at sea behind.", position: "center 40%", caption: "Khairul addressing the ship's company at a ceremony on the quayside." },
  },
  marina: {
    quote: "When someone is hurt, the first few minutes count. I want to be ready for them.",
    facts: { track: "enlistment", yearsServed: 5 },
    whyIJoined: [
      "I grew up in a kampung outside Alor Setar, surrounded by paddy fields. When I was fourteen, my uncle fell from a ladder during harvest. Nobody knew what to do, and we waited a long time for help. He recovered, but I never forgot how helpless everyone felt.",
      "After that I wanted to work in health care, but I also knew I would go crazy in one building every day. I wanted to be outside, moving, useful. A cousin who was serving told me about medical assistants in the Army, and it sounded like exactly what I was looking for.",
    ],
    gettingIn: [
      "I applied through an enlistment intake straight after my SPM results came out. My mother came with me to hand in my documents at the recruitment centre because she did not trust me to bring everything. She was right; I had forgotten one copy.",
      "The physical test scared me the most. I trained every evening on the bund between the paddy fields with my younger sister timing me on her phone. At the interview, they asked why I wanted to join. I told them about my uncle. I think that was the first time I said it out loud to strangers.",
    ],
    myWork: [
      "I support the medical team both in camp and in the field. In camp, that means first aid, health checks, keeping records and making sure our supplies and equipment are ready before every exercise. It is not exciting, but if a kit is missing something when you need it, that is a disaster.",
      "In the field, my job is to treat injuries quickly and get people safely to the next level of care. Most of what I see is small: blisters, sprains, heat exhaustion, cuts. But you have to be ready for the day it is not small.",
      "I also teach basic first aid to soldiers in other units. Watching a big, tough gunner nervously practise bandaging on a dummy is one of the small joys of my job.",
    ],
    day: [
      { time: "0600", activity: "Physical training, then breakfast with the medical team." },
      { time: "0800", activity: "Sick parade: seeing soldiers who need a check-up or treatment." },
      { time: "1100", activity: "Restock and check the medical kits for the next exercise." },
      { time: "1400", activity: "Teach a first-aid session to another unit." },
      { time: "1600", activity: "Update records and hand over to the evening duty team." },
    ],
    hardestMoment:
      "On a long exercise in hot weather, a soldier collapsed from heat illness while I was the closest medic. Everything I had trained for came back in order: check, cool, call, monitor. He was fine by the evening. I was the one who sat in the truck afterwards shaking.",
    bestMoment:
      "A few months later, he found me in the canteen and bought me teh tarik. He did not say much. He did not have to.",
    outsideWork: [
      "I go home to Kedah whenever I can, especially at harvest time, though my mother no longer lets me near the ladder. I also love baking. My kuih lapis is famous in my unit, or at least everyone says so when they want more.",
      "I am studying part-time for a diploma, slowly, one subject at a time. Some weeks it feels impossible. Most weeks it is fine.",
    ],
    whatsNext:
      "I want to finish my diploma and keep growing as a medic, maybe one day as a trainer for new medical assistants.",
    advice:
      "Stay fit and stay calm. Patients take their cue from you, so if you are steady, they feel safer.",
    workImage: { src: "/stories/army-marina-work.jpg", alt: "Marina checking a soldier's arm in a field medical tent.", position: "center 35%", caption: "Marina checking a soldier in the field medical tent." },
  },
  "ryu-tao": {
    quote:
      "My patients are the people who look after everyone else. I make sure they can keep going.",
    facts: { track: "specialist", yearsServed: 4 },
    whyIJoined: [
      "I grew up in George Town above my family's hardware shop. My father served before I was born, and his old photographs hung on the stairs. He did not talk about it much, but when he did, it was always about the people, never the equipment.",
      "I always knew I wanted to be a doctor. After medical school and my first hospital posting, though, I realised I did not want to spend my whole career in one building. The Army offered medicine with a clear purpose, and the chance to work wherever people needed me.",
      "Looking after the people who look after everyone else felt like the right way to serve, and a way to understand my father a little better.",
    ],
    gettingIn: [
      "I applied through a specialist intake. The documents check took longer than for most people because of all my medical certificates and registration papers. My mother photocopied everything twice to be safe.",
      "The physical test was humbling. I had spent years on night shifts surviving on vending machine snacks. I started training four months before, and my colleagues at the hospital thought I had lost my mind. At the interview, they asked how I would cope without a hospital's equipment around me. I said I would learn. That turned out to be the right answer and also an understatement.",
    ],
    myWork: [
      "In camp I run clinics, carry out health checks and help keep the unit fit to deploy. A lot of military medicine is prevention: making sure soldiers are healthy before anything happens, not just treating them after.",
      "In the field I work from a medical tent, treating whatever comes in and deciding who needs to move to a hospital. The decisions are the same as in a hospital, but you make them with less equipment, less information and often less sleep.",
      "I also lead and train the medical assistants in my team. They are excellent, and the more they can do confidently on their own, the safer everyone is when we are spread out.",
    ],
    day: [
      { time: "0630", activity: "Physical training, which I now enjoy, to my own surprise." },
      { time: "0800", activity: "Morning clinic: check-ups, injuries and follow-ups." },
      { time: "1100", activity: "Meeting with the unit about health before the next deployment." },
      { time: "1400", activity: "Training session with the medical assistants." },
      { time: "1600", activity: "Paperwork, referrals and checking on any patients under observation." },
    ],
    hardestMoment:
      "My first field exercise. It rained for four days straight, my boots never dried, and I treated more blisters than I had seen in my entire life. At three in the morning, in a muddy tent, I wondered what I had done. By the end of the week I had learned more about practical medicine than in a year of hospital work.",
    bestMoment:
      "When my father visited the camp on a family day. He walked around quietly, looked at the medical tent for a long time, and then said, \"Better than in my time.\" From him, that is a speech.",
    outsideWork: [
      "I play the guitar badly and cook Penang char kuey teow very well. I go home whenever I can, and I still help in the hardware shop on weekends, mostly by getting in the way.",
      "I also run with a small group from the camp. We are training for a half marathon. I am not the fastest, but I am the one who knows what to do when someone twists an ankle.",
    ],
    whatsNext:
      "I want to train further in emergency medicine and, eventually, help shape how the Army trains its medical teams.",
    advice:
      "Finish your studies well and keep yourself fit. A military doctor still has to march, carry kit and think clearly when tired.",
    workImage: { src: "/stories/army-ryu-tao-work.jpg", alt: "Ryu Tao kneeling on dusty ground, bandaging the leg of an injured soldier during a field exercise.", position: "center 35%", caption: "Ryu Tao treating a \"casualty\" during a field medical exercise." },
  },
  hakim: {
    quote: "Our team only hits the target when every person does their part, every time.",
    facts: { track: "enlistment", yearsServed: 7 },
    whyIJoined: [
      "I come from a fishing family in Terengganu. My father and my brothers go out before dawn, and I went with them from the time I could hold a rope. It taught me that hard work is normal and that a team is only as good as its weakest person.",
      "I was not a great student. I liked football and fixing things more than books. After SPM my friends were going to the city to work in factories, and I did not want that. One of my football coaches had served in the artillery, and he talked about it like it was the best team he had ever played in.",
    ],
    gettingIn: [
      "I applied for an enlistment intake. The aptitude test worried me most because of my school results, so I practised with old test booklets that my coach found for me. I passed, which surprised everyone, including me.",
      "The physical test was the easy part. Years on the boat had made me strong, and I ran on the beach every morning. At the interview, I was very nervous and spoke too fast. The officer told me to slow down and tell him about fishing. After that it was easy.",
    ],
    myWork: [
      "I am a gunner. Our team works the gun together, and every person has a job. Some of us handle the ammunition, some set up the gun, some check the numbers. If one person is slow or makes a mistake, the whole team fails.",
      "Most of our time is training and maintenance. We clean the gun, check every part and practise our drills again and again, until we can do them in the dark, in the rain, when we are tired. That repetition is the whole point. When it matters, your hands already know what to do.",
      "Seven years in, I now teach the new gunners. I am strict with them because I know why it matters, but I also remember how scared I was at the start.",
    ],
    day: [
      { time: "0600", activity: "Physical training with the battery." },
      { time: "0800", activity: "Gun maintenance: clean, check and record every part." },
      { time: "1000", activity: "Drills with the team, again and again, faster each time." },
      { time: "1400", activity: "Train the newer gunners on safety and their jobs." },
      { time: "1630", activity: "Football with the unit, if the field is free." },
    ],
    hardestMoment:
      "On my first live-firing exercise, I made a small mistake in my drill. The section commander saw it immediately and stopped everything. Nothing bad happened, because the checks worked. But he made me explain my mistake to the whole team. I never made that mistake again.",
    bestMoment:
      "Two years ago our team won the battery's drill competition. My father came to watch. He does not understand anything about artillery, but he understood the cheering.",
    outsideWork: [
      "I still play football every week, now in the unit team. I got married last year, and my wife is from Kelantan, so every Hari Raya we argue about whose kampung to visit first.",
      "When I go home, I still go out fishing with my father. On the boat nobody calls me a gunner. I am just the son who is out of practice.",
    ],
    whatsNext:
      "I want to lead my own gun team one day and keep teaching the young ones. I also want to take my wife to see the sea at home properly, without the arguments.",
    advice:
      "Do not worry if school was not your best thing. Be fit, be on time and listen. The Army will teach you the rest if you want to learn.",
    workImage: { src: "/stories/army-hakim-work.jpg", alt: "Hakim in ear protection, working the breech of an artillery gun at a field position.", position: "center 35%", caption: "Hakim loading the gun during a live-firing exercise." },
  },
  ilham: {
    quote: "Standing watch at night, you realise how much the ship trusts you.",
    facts: { track: "enlistment", yearsServed: 3 },
    whyIJoined: [
      "I am from Muar. My family runs a small mee bandung stall near the river, and I grew up serving customers after school. I liked people, but I did not want to stay at the stall forever. I wanted to see something bigger.",
      "My older cousin joined the Navy, and every time he came home he had new stories and looked more sure of himself. After SPM I told my parents I wanted to try. My mother cried. My father packed extra food for me.",
    ],
    gettingIn: [
      "I applied for an enlistment intake. I was most nervous about the swimming, honestly, because I could swim, but not well. I spent two months at the public pool every evening. The lifeguard started cheering for me by the end.",
      "The other stages were fine. At the interview they asked if I got seasick. I said I did not know, because I had never been on a ship. They laughed. I found out the answer later.",
    ],
    myWork: [
      "I am a seaman, which means I do a bit of everything on deck: mooring the ship, handling ropes and boats, maintenance, painting, keeping lookout and standing watch. It is physical work, and there is always something to do.",
      "The ship is very clean and very organised, and at first that annoyed me. Now I understand. If something is not where it should be, someone could get hurt, or something could break at the worst time.",
      "Night watch is my favourite. It is quiet, the stars are incredible and you are trusted to report everything you see. You feel very small and very important at the same time.",
    ],
    day: [
      { time: "0600", activity: "Wake up, clean the mess deck, breakfast." },
      { time: "0730", activity: "Morning muster and the day's job list." },
      { time: "0800", activity: "Deck work: ropes, maintenance and painting." },
      { time: "1400", activity: "Training drill, such as man overboard or firefighting." },
      { time: "2300", activity: "Night watch on lookout, if it is my turn." },
    ],
    hardestMoment:
      "My first week at sea, I was seasick almost the whole time. I still had to do my duties. I learned that you work, you are sick, you drink water, you work again. My senior gave me crackers and told me everyone goes through it. On the eighth day it stopped.",
    bestMoment:
      "The first time I was allowed to steer the ship, under supervision. My hands were sweating on the wheel. I sent a photo to my family and my father showed it to every customer at the stall for a week.",
    outsideWork: [
      "When I am ashore I go to the gym, play futsal and eat everything I missed at sea. I also help at the family stall when I go home, and the regular customers always ask about the Navy.",
      "I am learning to cook properly, because on the ship everyone takes turns helping in the galley, and I do not want to be the one who burns the rice again.",
    ],
    whatsNext:
      "I want to qualify for a specialist trade on board. I am interested in navigation equipment. I also want to save enough to help my parents open a second stall.",
    advice:
      "Learn to swim well before you apply, and do not be afraid of being seasick. Everyone is at the start. What matters is that you keep going.",
    workImage: { src: "/stories/navy-ilham-wide-work.jpg", alt: "Ilham on the deck of a grey ship at sea, working a steel wire on its drum.", position: "center", caption: "Ilham checking a wire on deck during his daily rounds at sea." },
  },
  zul: {
    quote: "Under the water it is quiet, but your mind has to be working the whole time.",
    facts: { track: "enlistment", yearsServed: 8 },
    whyIJoined: [
      "I grew up on the east coast of Sabah, where the sea is part of everyday life. As kids we free-dived for fun, holding our breath and chasing fish around the reef. I did not know it could be a job.",
      "After SPM I joined the Navy as a sailor because I wanted to stay close to the sea. A few years later, I saw the divers training, and something clicked. They were calm, precise and incredibly fit. I wanted to be like them.",
    ],
    gettingIn: [
      "I first joined through an enlistment intake. The physical test was not difficult for me, but the interview was. I was shy and gave very short answers. The officer kept asking follow-up questions until I relaxed and started talking about the reef.",
      "Becoming a diver came later and was a separate step inside the Navy. Dive training was the hardest thing I have ever done, physically and mentally. Many people did not finish. The ones who did were not always the strongest; they were the ones who did not panic.",
    ],
    myWork: [
      "As a clearance diver, I work underwater in places most people would never want to go: dark water, strong currents, around ship hulls and harbour structures. Our work includes searching, inspecting and clearing things that could be dangerous.",
      "Every dive is planned carefully. We check our equipment again and again, we know our times and depths, and we always dive with a partner. Under the water you cannot talk normally, so you rely on signals and trust.",
      "Most of the job is training and preparation. People imagine action all the time, but really it is discipline: practise until it is automatic, then practise again.",
    ],
    day: [
      { time: "0600", activity: "Swim or run to start the day. Divers have to stay very fit." },
      { time: "0800", activity: "Dive brief and equipment checks with my team." },
      { time: "0930", activity: "Training dives in the harbour: searches and inspections." },
      { time: "1400", activity: "Clean, repair and check all the dive equipment." },
      { time: "1600", activity: "Debrief and plan the next day's dives." },
    ],
    hardestMoment:
      "During dive training, there was an exercise where we had to solve a problem with our equipment underwater with almost no visibility. My heart was racing and I wanted to surface. I remembered the instructor saying, \"Stop, breathe, think.\" I did exactly that, fixed the problem and finished the exercise. I still use those words every day.",
    bestMoment:
      "Being trusted to lead a dive team for the first time. My old instructor was watching from the boat. When we came up, he gave me a thumbs up. That was all, and it was everything.",
    outsideWork: [
      "When I go home to Sabah, I still dive on the reef just for fun, no equipment, no plan, just the fish. My nephews follow me everywhere now.",
      "I also help with a beach clean-up group whenever I am home. The sea gave me a career, so I try to give something back.",
    ],
    whatsNext:
      "I want to become a dive instructor and help train the next group of divers. I want to teach them to stay calm, because that is what keeps everyone alive.",
    advice:
      "Get comfortable in the water long before you apply: swim, snorkel, learn to relax. And learn to control your fear. Strength helps, but calm is what gets you through.",
    workImage: { src: "/stories/navy-zul-portrait-work.jpg", alt: "Zul underwater in full diving gear, swimming above a reef.", position: "center 55%", caption: "Zul on a training dive, checking the seabed." },
  },
  nur: {
    quote: "At sea, the nearest hospital can be days away. That makes our team important.",
    facts: { track: "enlistment", yearsServed: 6 },
    whyIJoined: [
      "I am from Melaka. My mother is a nurse, and I grew up hearing hospital stories at the dinner table. When I finished my diploma in nursing, everyone expected me to go to a hospital like her.",
      "I worked in a private clinic for a year first. It was good experience, but I felt something was missing. A friend in the Navy told me about medical assistants at sea, how you have to handle things on your own because there is no hospital nearby. That challenge was exactly what I was looking for.",
    ],
    gettingIn: [
      "I applied through an enlistment intake with my diploma. My documents were all ready because my mother made a checklist and ticked every item herself. The swimming made me nervous, so I took lessons on weekends for three months.",
      "At the interview, they asked how I would cope being away from my family for long periods. I said I did not know yet, but that I would learn. I think they appreciated the honesty.",
    ],
    myWork: [
      "On board, I am part of a small medical team that looks after everyone on the ship. We run the sick bay, treat injuries and illnesses, keep health records and make sure our medical supplies are always complete before we sail.",
      "At sea, you have to be ready for anything: burns from the engine room, cuts on deck, fevers, even emergencies. The nearest hospital may be days away, so we have to stabilise patients and keep them safe until help arrives.",
      "I also teach first aid to the crew. On a ship, everyone needs to know the basics, because the person next to you might be the first one to help.",
    ],
    day: [
      { time: "0630", activity: "Check the sick bay and any patients from the night." },
      { time: "0800", activity: "Morning clinic for the crew." },
      { time: "1000", activity: "Check and restock medical supplies around the ship." },
      { time: "1400", activity: "First-aid training for a group of sailors." },
      { time: "1600", activity: "Update health records and plan for the next day." },
    ],
    hardestMoment:
      "One night at sea, a sailor was badly hurt in the engine room. It was just me and one senior medic. We stabilised him and looked after him for hours until he could be moved. I did not realise how tired I was until it was over and I sat down.",
    bestMoment:
      "When that sailor came back to the ship months later, fully recovered, he came straight to the sick bay to say thank you. He brought my favourite dodol from home.",
    outsideWork: [
      "When I am ashore, I visit my mother, and we compare nursing stories. She still thinks hospitals are harder. I disagree.",
      "I enjoy cycling, and I am trying to visit every state in Malaysia on my bike over the next few years. I have done four so far.",
    ],
    whatsNext:
      "I want to keep developing my skills in emergency care and maybe, in the future, train other medical assistants for life at sea.",
    advice:
      "If you want to work in medicine and you want adventure, this is a good path. Be ready to learn constantly and to stay calm when things go wrong.",
    workImage: { src: "/stories/navy-nur-work.jpg", alt: "Nur in gloves, preparing equipment beside a donor at a blood donation drive.", position: "center 40%", caption: "Nur at a blood donation drive run by the Navy medical team." },
  },
  farah: {
    quote: "The first time I flew solo, I knew I had found the right job.",
    facts: { track: "officer", yearsServed: 7 },
    whyIJoined: [
      "I grew up in Shah Alam, not far from the airport. As a child, I used to go with my father to watch the planes take off. While other kids were waving at the passengers, I was looking at the cockpit.",
      "I studied aerospace engineering because I wanted to understand how aircraft really work. But the more I learned, the more I knew I wanted to be the one flying them. During my final year, I went to a career fair and spoke to an Air Force pilot. By the end of the conversation, I had decided.",
    ],
    gettingIn: [
      "I applied through an officer intake after graduating. The aptitude test was challenging, especially the parts about reaction and spatial awareness, but I had prepared well. The medical stage was very thorough. I was nervous about my eyesight, but it was fine.",
      "The interview was the stage I prepared for most. They asked why I wanted to fly. I told them about watching planes with my father. They also asked how I handle failure, and I talked about a group project that went badly in my second year. Honesty helped.",
    ],
    myWork: [
      "Flight training was the most demanding thing I have ever done. Every flight is assessed, every mistake is discussed and you are always learning. But nothing compares to the moment you take off alone for the first time.",
      "Now I fly as a qualified pilot. A flying day is mostly preparation: briefings, planning, studying the weather and checking the aircraft. The flight itself might be a few hours, but the work around it fills the whole day.",
      "People sometimes ask what it is like being a woman pilot. In the cockpit, the aircraft does not care, and my squadron treats me like anyone else. I hope that girls who see me realise this job is open to them too.",
    ],
    day: [
      { time: "0630", activity: "Weather check and read the day's flying programme." },
      { time: "0800", activity: "Briefing with my instructor or flight lead." },
      { time: "0930", activity: "Pre-flight checks and the flight itself." },
      { time: "1300", activity: "Debrief: we go through the flight in detail." },
      { time: "1500", activity: "Study, simulator practice and planning for tomorrow." },
    ],
    hardestMoment:
      "During training, I had a flight where nothing went right. I was behind the aircraft the whole time, and my instructor's debrief was long and very honest. That night I wondered if I was good enough. The next morning I went back, studied every mistake and flew much better. Learning to recover from a bad day is part of the job.",
    bestMoment:
      "My first solo flight. My instructor climbed out, closed the canopy and gave me a thumbs up. I was alone in the aircraft. I took off, and for a few minutes I just smiled the whole time.",
    outsideWork: [
      "I love swimming and rock climbing, which helps with fitness and focus. I also visit schools when I can to talk about aviation, especially to girls who think flying is not for them.",
      "My family still goes to watch the planes. Now my father points up and tells strangers, \"My daughter flies those.\"",
    ],
    whatsNext:
      "I want to keep growing as a pilot and, one day, become a flight instructor. I would also love to fly in an aerial display team.",
    advice:
      "Study hard, keep fit and be honest about your mistakes. Pilots are not people who never make mistakes; they are people who learn from them fast.",
    workImage: { src: "/stories/af-farah-pilot-work.jpg", alt: "Farah in helmet and oxygen mask, seated in the cockpit of a fighter jet.", position: "center 40%", caption: "Farah in the cockpit, ready for take-off." },
  },
  ahmad: {
    quote: "Every aircraft that takes off safely has my team's work in it.",
    facts: { track: "enlistment", yearsServed: 10 },
    whyIJoined: [
      "I grew up in Seremban, and I was always taking things apart. Radios, fans, my bicycle, my brother's toy car, which he still has not forgiven me for. My parents were patient, mostly.",
      "I did a diploma in mechanical engineering and worked at a car workshop for a while. It was fine, but cars started to feel small. An uncle who worked on aircraft in the Air Force told me what his work was like, and I could not stop thinking about it.",
    ],
    gettingIn: [
      "I applied through an enlistment intake with my diploma. The aptitude test had a lot of mechanical reasoning, which I enjoyed. The physical test was harder; working in a workshop does not make you a runner. I trained for two months, every morning before work.",
      "At the interview, they asked me to describe a problem I had solved. I told them about a strange engine noise at the workshop that took me three days to find. They asked a lot of follow-up questions. I think they wanted to see if I would give up.",
    ],
    myWork: [
      "I am an aircraft technician. My team inspects, maintains and repairs the aircraft so they are safe to fly. Every task follows a procedure, every step is checked and every job is recorded. There is no room for \"good enough\".",
      "Before every flight, we do inspections. After every flight, we check again. Some days it is routine. Other days we find something that needs fixing before the next flight, and then we work until it is right, no matter how long it takes.",
      "After ten years, I also supervise younger technicians. I tell them what my first supervisor told me: if you are not sure, stop and ask. An aircraft is not a place for guessing.",
    ],
    day: [
      { time: "0630", activity: "Arrive at the hangar and check the day's flying programme." },
      { time: "0700", activity: "Pre-flight inspections on the aircraft." },
      { time: "1000", activity: "Scheduled maintenance tasks in the hangar." },
      { time: "1300", activity: "After-flight inspections when the aircraft return." },
      { time: "1600", activity: "Complete the records and hand over to the next shift." },
    ],
    hardestMoment:
      "Once, during a pre-flight inspection, I found a small fault that others had missed. The aircraft was scheduled for an important flight, and everyone was waiting. I had to tell my supervisor it could not fly yet. It was not a popular decision that morning, but it was the right one, and my supervisor backed me.",
    bestMoment:
      "A pilot I had never met came to the hangar to thank our team after a long deployment. He said he never once worried about the aircraft. That is the best compliment a technician can get.",
    outsideWork: [
      "I am married with three children. Weekends are busy. I still fix everything in the house, and my eldest son now watches and asks questions, just like I did.",
      "I am restoring an old Vespa with my father. It has been three years. It still does not run. We are in no hurry.",
    ],
    whatsNext:
      "I want to take more advanced qualifications and become a senior supervisor, so I can help train the next generation of technicians.",
    advice:
      "If you like fixing things, this is a great career. But be patient and careful. In aviation, being careful matters more than being fast.",
    workImage: { src: "/stories/af-ahmad-work.jpg", alt: "Ahmad sharing a laugh with two pilots beside a fighter jet in a hangar.", position: "center 40%", caption: "Ahmad with the pilots after handing over an aircraft that is ready to fly." },
  },
  "mei-xia": {
    quote: "From the tower, I can see the whole picture. Keeping it safe is my job.",
    facts: { track: "specialist", yearsServed: 5 },
    whyIJoined: [
      "I grew up in Kuala Lumpur, in a busy family where everyone talked at the same time. Maybe that is why I am good at listening to five things at once. I studied physics because I liked understanding complicated systems.",
      "After graduating, I did not know what I wanted to do. A friend's father, who had worked in air traffic control, said I had the right kind of brain for it: calm, organised and quick. I did not know the Air Force had air traffic controllers until I looked it up that night.",
    ],
    gettingIn: [
      "I applied through a specialist intake. The aptitude test was intense, with lots of questions about spatial awareness and memory. I loved it. The physical test was the opposite; I had never been sporty. I joined a running club and slowly built up my fitness.",
      "In the interview, they asked how I handle stress. I said I make lists. They asked what happens when the list falls apart. I said I make a shorter list. They smiled. I think that was the right answer.",
    ],
    myWork: [
      "As an air traffic controller, I manage the aircraft moving around the airfield and the airspace around it. I give pilots instructions for take-off, landing and moving safely around each other. Every instruction must be clear, correct and on time.",
      "On a busy day, I might be handling many aircraft at once, plus vehicles on the airfield and changing weather. You have to keep the whole picture in your head and stay calm, because the pilots can hear in your voice if you are not.",
      "Training never really stops. We practise emergencies regularly, so if something happens, we already know exactly what to do.",
    ],
    day: [
      { time: "0630", activity: "Shift brief: weather, flying programme and any changes." },
      { time: "0700", activity: "Take over the position in the tower." },
      { time: "0900", activity: "Busy period: departures, arrivals and training flights." },
      { time: "1200", activity: "Break, because controllers must rest to stay sharp." },
      { time: "1300", activity: "Back on position, then hand over to the next shift." },
    ],
    hardestMoment:
      "During my first months in the tower, an aircraft declared an emergency while I was on position. My mind went blank for a second. Then my training took over. I followed the procedure, coordinated with the emergency services and guided the aircraft in safely. Afterwards I went to the bathroom and cried, just from the relief.",
    bestMoment:
      "That same pilot came to the tower later to thank me personally. He said my voice was calm and clear. I did not tell him how my hands were shaking.",
    outsideWork: [
      "I still run with my running club, which I joined for the physical test. I have now finished two half marathons. I also play the piano, which helps me relax after a busy shift.",
      "On weekends, I have dim sum with my family. They always ask if I saw anything exciting from the tower. I tell them that if I did my job well, nothing exciting happened.",
    ],
    whatsNext:
      "I want to qualify for more complex controller positions and, later, become an instructor. I enjoy teaching people how to stay calm.",
    advice:
      "If you are calm, organised and good at thinking about many things at once, consider air traffic control. It is a job where your voice keeps people safe.",
    workImage: { src: "/stories/af-mei-xia-wide-work.jpg", alt: "Mei Xia on the flight line wearing a headset, with a fighter jet and the control tower behind her.", position: "center 80%", zoom: 1.4, caption: "Mei Xia on the flight line, where she sometimes goes to see the aircraft she guides from the tower." },
  },
};
