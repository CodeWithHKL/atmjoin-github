import { SiteFrame } from "@/components/site/SiteFrame";
import { SiteHeader } from "@/components/site/SiteHeader";
import { MAIN_CONTENT_ID } from "@/components/site/SkipLink";

// Login and signup keep the navbar (the way back to the site, and the theme toggle) but drop the footer: the
// poster fills the screen, and a footer below it would only be reached by scrolling past the form.
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <SiteFrame>
      <SiteHeader />
      <main id={MAIN_CONTENT_ID} tabIndex={-1}>
        {children}
      </main>
    </SiteFrame>
  );
}
