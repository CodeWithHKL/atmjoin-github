// Shared by the footer's legal pages (privacy policy, accessibility statement): same layout, content as data.

// "We" on these pages is the portal, never the ATM (owner's choice, decisions.md 2026-11-29), so every legal page
// shows this notice.
export const PROTOTYPE_NOTICE =
  "ATM Join is a final-year student project, not an official Malaysian Armed Forces website. All data in it is sample data. Do not enter real personal details.";

export interface LegalTerm {
  term: string;
  text: string;
}

export interface LegalLink {
  /** Sentence text before the link. */
  before: string;
  label: string;
  href: string;
  after: string;
}

export interface LegalSectionContent {
  id: string;
  title: string;
  paragraphs?: string[];
  /** Plain list. */
  points?: string[];
  /** Labelled list (term, then what it means). */
  terms?: LegalTerm[];
  /** Paragraphs shown after the list. */
  closing?: string[];
  /** Not settled for a real deployment: shown with a "To be confirmed by ATM" tag. */
  toBeConfirmed?: boolean;
  link?: LegalLink;
}
