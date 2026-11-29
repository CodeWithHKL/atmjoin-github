import { SiteFrame } from "@/components/site/SiteFrame";
import { SiteHeader } from "@/components/site/SiteHeader";

// Login and signup keep the navbar (the way back to the site, and the theme toggle) but drop the footer: the
// poster fills the screen, and a footer below it would only be reached by scrolling past the form.
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <SiteFrame>
      <SiteHeader />
      <main>{children}</main>
    </SiteFrame>
  );
}
