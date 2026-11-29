// Content of the accessibility statement. Every claim must match the site as built: when a known issue is fixed,
// move it out of "Known issues", and when a feature is removed, take it out of "What you can do".

import type { LegalSectionContent } from "./types";

export const ACCESSIBILITY_LAST_UPDATED = "29 November 2026";

export const ACCESSIBILITY_SECTIONS: LegalSectionContent[] = [
  {
    id: "about",
    title: "About this statement",
    paragraphs: [
      "We want everyone who may want to join the Army, the Navy or the Air Force to be able to use ATM Join. This statement covers the whole website: the public pages and the applicant, recruiter and administrator accounts.",
    ],
  },
  {
    id: "our-target",
    title: "Our target",
    paragraphs: [
      "We aim to meet the Web Content Accessibility Guidelines (WCAG) 2.1 at level AA.",
      "The site partly meets this target. The issues we know about are listed below, and the site has not yet been tested independently.",
    ],
  },
  {
    id: "what-you-can-do",
    title: "What you can do on this site",
    points: [
      "Choose light, dark or system mode. Your choice is remembered on your device.",
      "Use the site on a phone, tablet or computer. The layout adapts to narrow screens.",
      "Move through every page with a keyboard. The item in focus always has a visible outline.",
      "Use a screen reader. Pages have headings and landmarks, every form field has a label, and messages such as errors and search results are read out when they appear.",
      "Pause the slideshow on the home page.",
      "Show or hide what you type in a password field.",
      "Read statuses without relying on colour. Every status and result comes with a word, not only a colour.",
      "Read charts as text. Each chart in the staff pages has a written summary and a table view.",
      "Ask your device for less motion or less transparency. Most animations then stop, and see-through panels become more solid.",
    ],
  },
  {
    id: "known-issues",
    title: "Known issues",
    points: [
      'There is no "Skip to main content" link yet, so keyboard users move through the menu on every page before reaching the content.',
      "Two short animations still play when your device asks for less motion: the circle that spreads when you switch the theme, and the menu bar sliding away as you scroll.",
      "The login and signup forms sit over a photo. Over the darkest parts of it, a few field borders and the password strength bar are fainter than they should be. Each strength level also has a written label.",
      "Documents that applicants upload, such as scanned certificates, are images. A screen reader cannot read their contents.",
      "The site is only in English for now. Bahasa Malaysia is planned.",
    ],
  },
  {
    id: "how-we-tested",
    title: "How we tested",
    paragraphs: [
      "The site has been checked by its developer: with a keyboard, at phone and desktop sizes, in light and dark mode, and by calculating colour contrast. It has not yet been checked with an automated accessibility tool or by people who use assistive technology.",
    ],
  },
  {
    id: "technology",
    title: "Technology",
    paragraphs: [
      "The site relies on HTML, CSS and JavaScript, and is built for current versions of the major browsers.",
    ],
  },
  {
    id: "feedback",
    title: "Tell us about a problem",
    paragraphs: [
      "If something on this site is hard to use, or you need information in a different format, tell us. Say which page it was and what went wrong.",
    ],
    link: {
      before: "Use our ",
      label: "contact page",
      href: "/guide/contact",
      after: ". How quickly you will get a reply is to be confirmed.",
    },
    toBeConfirmed: true,
  },
];
