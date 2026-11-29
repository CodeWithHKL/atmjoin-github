import { SiteFrame } from "@/components/site/SiteFrame";
import { SiteHeader } from "@/components/site/SiteHeader";
import { MAIN_CONTENT_ID } from "@/components/site/SkipLink";

// Recruiter and super admin pages: the navbar shows the role's own menu instead of the public one, and there is no
// public footer, so the work pages end cleanly. The public site stays one click away in the account menu.
export default function StaffLayout({ children }: { children: React.ReactNode }) {
  return (
    <SiteFrame>
      <SiteHeader variant="staff" />
      <main id={MAIN_CONTENT_ID} tabIndex={-1}>
        {children}
      </main>
    </SiteFrame>
  );
}
