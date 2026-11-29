// Content of the privacy policy, in one place so it can be translated later. It describes only what the portal
// really does: change it when the data model, access rules or cookies change.

import type { LegalSectionContent } from "./types";

export const PRIVACY_LAST_UPDATED = "29 November 2026";

export const PRIVACY_SECTIONS: LegalSectionContent[] = [
  {
    id: "about",
    title: "About this policy",
    paragraphs: [
      "This policy explains how ATM Join handles personal data. ATM Join is one recruitment portal for the Army, the Navy and the Air Force. It covers this website and every account on it: applicants, recruiters and administrators.",
      "We handle personal data in line with the principles of Malaysia's Personal Data Protection Act 2010.",
    ],
  },
  {
    id: "what-we-collect",
    title: "What we collect",
    terms: [
      {
        term: "Your account",
        text: "Your email address and password. The password is stored only in scrambled (hashed) form, so no one, including our staff, can read it.",
      },
      {
        term: "Your profile",
        text: "Your full name, IC number, date of birth, gender, citizenship, highest education and, for degree holders, your CGPA. Your phone number and address, if you give them.",
      },
      {
        term: "Your documents",
        text: "Files you upload, such as a copy of your IC, your academic certificates and a photo.",
      },
      {
        term: "Your applications",
        text: "The intakes you apply to, your progress through the stages, and your answer to an offer.",
      },
      {
        term: "Your assessment results",
        text: "The tests take place in person. Afterwards a recruiter enters each result by hand: your aptitude score, height and weight, the doctor's verdict and notes, physical test results and interview score.",
      },
      {
        term: "Sign-in records",
        text: "Each attempt to log in, with the email address used and the time, so that repeated wrong passwords can be blocked.",
      },
    ],
  },
  {
    id: "why-we-use-it",
    title: "Why we use it",
    points: [
      "To check that you meet an intake's requirements: citizenship, age and education.",
      "To run the five recruitment stages: verification, aptitude, medical, physical and interview.",
      "To rank the applicants who passed every stage and recommend who is selected or waitlisted.",
      "To make you an offer and record whether you accept or decline it.",
      "To notify you in the portal about your schedule, your results and your offer.",
      "To keep the portal secure and keep a record of who changed what.",
    ],
    closing: [
      "The ranking is only a recommendation. A recruiter reviews it and confirms the final selection.",
      "We do not use your data for marketing, and we do not sell it.",
    ],
  },
  {
    id: "who-can-see-it",
    title: "Who can see it",
    terms: [
      {
        term: "You",
        text: "Your own profile, documents, applications, schedule and offers.",
      },
      {
        term: "Recruiters",
        text: "Only recruiters of the service (Army, Navy or Air Force) you applied to. A recruiter for one service cannot see applications to another.",
      },
      {
        term: "Administrators",
        text: "They manage recruiter accounts and see overall figures. They cannot see your IC number or medical results unless they give a reason, and every time they do, it is recorded.",
      },
    ],
    closing: [
      "IC numbers, medical results, doctor's notes, addresses and phone numbers are never shown in lists or written into logs.",
    ],
  },
  {
    id: "your-results",
    title: "What you see about your results",
    paragraphs: [
      "For each stage you see whether you passed or failed. If your application ends, you see the stage where it ended. You also see your schedule and any offer.",
      "Scores, measurements and doctor's notes are not shown to applicants. Recruiters use them only to assess and rank applicants.",
    ],
  },
  {
    id: "how-we-protect-it",
    title: "How we protect it",
    points: [
      "Passwords are stored hashed, never as plain text.",
      "Login attempts are limited, to block password guessing.",
      "Each person sees only what their role and service allow, and this is checked on our server on every request.",
      "An account that is deactivated loses access at once.",
      "Every change is written to an audit log that cannot be edited. It names the fields that changed, never their values.",
    ],
    closing: [
      "No system is perfectly secure. If you think your account has been misused, contact us.",
    ],
  },
  {
    id: "cookies",
    title: "Cookies and browser storage",
    terms: [
      {
        term: "Sign-in cookies",
        text: "Keep you signed in and protect the sign-in form against forged requests. The portal cannot work without them.",
      },
      {
        term: "Theme setting",
        text: "Your choice of light, dark or system mode, saved in your own browser. It is not a cookie and is never sent to us.",
      },
    ],
    closing: ["We do not use tracking, analytics or advertising cookies."],
  },
  {
    id: "sharing",
    title: "Sharing your data",
    paragraphs: [
      "Your data stays in this portal. It is not sent to government systems such as JPN, to other organisations or to advertisers.",
      "The portal does not send emails or text messages. Every message to you appears in your account.",
    ],
  },
  {
    id: "how-long",
    title: "How long we keep it",
    paragraphs: [
      "We keep your data for as long as it is needed for recruitment and as the law requires. Intakes that have applications are never deleted, so the recruitment record stays complete.",
    ],
    toBeConfirmed: true,
  },
  {
    id: "your-choices",
    title: "Your choices",
    points: [
      "View and update your profile at any time from your account.",
      "Add documents at any time. Once a verified application uses your documents, they can no longer be replaced or removed.",
      "Withdraw an application before the interview stage.",
      "Accept or decline an offer.",
    ],
    closing: [
      "To get a copy of your data, correct something you cannot change yourself, or close your account, contact us. The portal cannot do these for you yet.",
    ],
  },
  {
    id: "changes",
    title: "Changes to this policy",
    paragraphs: ["If we change this policy, we will update the date at the top of this page."],
  },
  {
    id: "contact",
    title: "Contact us",
    link: {
      before: "For questions about this policy or your data, use our ",
      label: "contact page",
      href: "/guide/contact",
      after: ".",
    },
  },
];
