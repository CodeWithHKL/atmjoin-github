import { Suspense } from "react";
import { SessionNavbar } from "@/components/site/SessionNavbar";
import { SiteNavbar } from "@/components/site/SiteNavbar";

// The page body stays static; only the navbar waits for the session. Until then it shows the signed-out navbar.
export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<SiteNavbar role={null}>{children}</SiteNavbar>}>
      <SessionNavbar>{children}</SessionNavbar>
    </Suspense>
  );
}
