import { MENU } from "@/components/site/menu";
import type { SubItem } from "@/components/site/menu";

export interface SitemapGroup {
  label: string;
  /** The group's own page; the heading links to it when set. */
  href?: string;
  links: SubItem[];
}

// Built from the navbar menu, so a page added there appears here too. Signed-in pages are left out: visitors
// cannot open them, and signed-in users reach them from their account menu.
export const SITEMAP_GROUPS: SitemapGroup[] = [
  // Home has no subpages, so it is listed under "This site" rather than as an empty group
  ...MENU.filter((item) => item.sub).map((item) => ({
    label: item.label,
    href: item.href,
    links: item.sub ?? [],
  })),
  {
    label: "Your account",
    links: [
      { label: "Log in", href: "/login" },
      { label: "Sign up", href: "/signup" },
    ],
  },
  {
    label: "This site",
    links: [
      { label: "Home", href: "/" },
      { label: "Privacy policy", href: "/privacy" },
      { label: "Accessibility", href: "/accessibility" },
      { label: "Sitemap", href: "/sitemap" },
    ],
  },
];
