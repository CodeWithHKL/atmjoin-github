// Every FAQ question, grouped by topic. Answers describe this site and point to the page that holds the detail; they state
// no policy beyond how this portal works. Placeholder wording: replace with approved ATM copy.
export interface Faq {
  id: string;
  question: string;
  answer: string;
  // Page that holds the full answer
  link?: { label: string; href: string };
}

export interface FaqGroupData {
  id: string;
  title: string;
  items: Faq[];
}


export const FAQ_GROUPS: FaqGroupData[] = [
  {
    id: "getting-started",
    title: "Getting started",
    items: [
      {
        id: "start",
        question: "Where do I start?",
        answer:
          "Take a look at the branches and tracks, then check the requirements for the track you are interested in.",
        link: { label: "See the careers", href: "/careers" },
      },
      {
        id: "services",
        question: "What is the difference between the Army, Navy and Air Force?",
        answer:
          "The Army serves on land, the Navy at sea and the Air Force in the air. Each has its own roles and intakes.",
        link: { label: "Compare the branches", href: "/branches" },
      },
      {
        id: "tracks",
        question: "What are the three tracks?",
        answer:
          "Officer, Enlistment and Specialist. Your qualifications decide which track you can join, and each has its own career path.",
        link: { label: "See the tracks", href: "/careers/tracks" },
      },
      {
        id: "fit",
        question: "How do I find out which suits me?",
        answer:
          "Answer a few quick questions and get a suggestion for the service and track that may suit you.",
        link: { label: "Find your fit", href: "/find-your-fit" },
      },
    ],
  },
  {
    id: "eligibility",
    title: "Eligibility",
    items: [
      {
        id: "who",
        question: "Who can apply?",
        answer:
          "Every applicant must meet the general requirements, plus the requirements for their track.",
        link: { label: "General requirements", href: "/eligibility/general" },
      },
      {
        id: "qualifications",
        question: "What qualifications do I need?",
        answer:
          "It depends on the track: a degree, SPM or a diploma, or a professional qualification for a specific role.",
        link: { label: "Check your track", href: "/eligibility" },
      },
      {
        id: "age",
        question: "Is there an age limit?",
        answer:
          "Yes. Each intake sets its own age range, shown on the intake page, and your age is checked on the day you apply.",
      },
      {
        id: "medical",
        question: "Do I need to pass a medical and fitness test?",
        answer:
          "Yes. Every applicant has a medical examination and a physical fitness test as part of selection.",
        link: { label: "Medical and Physical", href: "/eligibility/medical-and-physical" },
      },
    ],
  },
  {
    id: "applying",
    title: "Applying",
    items: [
      {
        id: "how",
        question: "How do I apply?",
        answer:
          "Choose an intake, fill in your details, upload your documents, then review and submit.",
        link: { label: "How to apply", href: "/guide/how-to-apply" },
      },
      {
        id: "account",
        question: "Do I need an account to apply?",
        answer:
          "Yes. Sign up with your email address and a password, fill in your profile, then apply to an intake.",
        link: { label: "How to apply", href: "/guide/how-to-apply" },
      },
      {
        id: "documents",
        question: "What documents do I need?",
        answer:
          "A copy of your identity card, your highest academic certificate and a photo, before you apply. Some intakes ask for more, such as your SPM certificate or a transcript; the intake's page lists them.",
        link: { label: "See the documents list", href: "/guide/how-to-apply#documents" },
      },
      {
        id: "several-intakes",
        question: "Can I apply for more than one intake?",
        answer:
          "Yes, up to two active applications at a time. An application stops counting once it ends, or if you withdraw it.",
      },
      {
        id: "fee",
        question: "Is there a fee to apply?",
        answer: "No. Applying through this portal is free.",
      },
    ],
  },
  {
    id: "selection",
    title: "Selection",
    items: [
      {
        id: "stages",
        question: "What are the five stages?",
        answer:
          "Verification, Aptitude, Medical, Physical and Interview, in that order. Every application follows them.",
        link: { label: "Read the five stages", href: "/guide/five-stages" },
      },
      {
        id: "follow",
        question: "How do I follow my application?",
        answer:
          "After you apply you go through five stages in the same order. Your progress is shown under My applications, and updates appear in your notifications.",
        link: { label: "Read the five stages", href: "/guide/five-stages" },
      },
      {
        id: "duration",
        question: "How long does selection take?",
        answer:
          "It depends on the intake. The date, time and venue of each stage appear on your Applications page as soon as the recruiters set them.",
      },
      {
        id: "missed",
        question: "What happens if I miss a stage?",
        answer:
          "Contact the recruitment team for your branch before the stage if you cannot attend. If you miss it, you may not be able to continue with that intake.",
      },
    ],
  },
  {
    id: "offers",
    title: "Offers",
    items: [
      {
        id: "result",
        question: "How will I know the result?",
        answer:
          "In your notifications and under My applications. The portal does not send email or text messages, so log in to check.",
        link: { label: "Read the five stages", href: "/guide/five-stages" },
      },
      {
        id: "several",
        question: "Can I accept more than one offer?",
        answer: "No. Accepting an offer withdraws your other applications.",
      },
      {
        id: "no-answer",
        question: "What if I do not answer my offer in time?",
        answer:
          "The offer lapses at the end of the date shown on it, Malaysia time, and the place is no longer held for you.",
        link: { label: "Offers", href: "/guide/offers" },
      },
      {
        id: "ask",
        question: "Who do I ask about my result?",
        answer: "Use the contact page to reach the right team.",
        link: { label: "Contact", href: "/guide/contact" },
      },
    ],
  },
  {
    id: "life",
    title: "Life in ATM",
    items: [
      {
        id: "benefits",
        question: "What benefits do I receive?",
        answer:
          "Pay, housing, medical care, education, career growth and family support.",
        link: { label: "See the benefits", href: "/life-in-atm/benefits" },
      },
      {
        id: "postings",
        question: "Where could I be posted?",
        answer:
          "Anywhere in Malaysia, depending on the needs of the service. Your branch and role shape where you are likely to serve.",
      },
    ],
  },
  {
    id: "help",
    title: "Help",
    items: [
      {
        id: "help",
        question: "Who do I contact for help?",
        answer: "Use the contact page to reach the right team.",
        link: { label: "Contact", href: "/guide/contact" },
      },
      {
        id: "stories",
        question: "Where can I read people's stories?",
        answer: "Meet people who serve in the ATM and see what a career could look like.",
        link: { label: "People stories", href: "/life-in-atm/stories" },
      },
    ],
  },
];

const ALL = FAQ_GROUPS.flatMap((g) => g.items);

// Pick questions by id, in the order given, so other pages reuse the same answers
export const pickFaqs = (ids: string[]): Faq[] =>
  ids.map((id) => {
    const f = ALL.find((x) => x.id === id);
    if (!f) throw new Error(`Unknown FAQ id: ${id}`);
    return f;
  });

// The four questions shown on the Guide page
export const FAQS: Faq[] = pickFaqs(["start", "account", "follow", "help"]);

// Keep the questions where every typed word starts a word in the question, answer or link label (case-insensitive), so
// "age" finds "age limit" but not "stage". Topics left with no questions are dropped. An empty query returns every topic.
export const filterFaqGroups = (groups: FaqGroupData[], query: string): FaqGroupData[] => {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return groups;
  return groups
    .map((g) => ({
      ...g,
      items: g.items.filter((f) => {
        const tokens = `${f.question} ${f.answer} ${f.link?.label ?? ""}`
          .toLowerCase()
          .split(/[^a-z0-9]+/);
        return words.every((w) => tokens.some((t) => t.startsWith(w)));
      }),
    }))
    .filter((g) => g.items.length > 0);
};
