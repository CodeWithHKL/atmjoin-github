import { Suspense } from "react";
import { SessionNavbar } from "@/components/site/SessionNavbar";
import { SiteNavbar } from "@/components/site/SiteNavbar";

// The page body stays static; only the navbar waits for the session. Until then it shows the signed-out navbar.
// On routes whose path is only known per request (such as an intake code) the navbar reads the path at request
// time too, so the signed-out fallback needs its own boundary.
export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense
      fallback={
        <Suspense fallback={null}>
          <SiteNavbar role={null}>{children}</SiteNavbar>
        </Suspense>
      }
    >
      <SessionNavbar>{children}</SessionNavbar>
    </Suspense>
  );
}
