import { Suspense } from "react";
import { Footer } from "@/components/site/Footer";
import { SessionNavbar } from "@/components/site/SessionNavbar";
import { SiteFrame } from "@/components/site/SiteFrame";
import { SiteNavbar } from "@/components/site/SiteNavbar";

// The page body stays static; only the navbar waits for the session, and shows the signed-out navbar until then.
// On routes whose path is only known per request (such as an intake code) the navbar reads the path at request
// time too, so the signed-out fallback needs its own boundary.
export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <SiteFrame>
      <Suspense
        fallback={
          <Suspense fallback={null}>
            <SiteNavbar role={null} />
          </Suspense>
        }
      >
        <SessionNavbar />
      </Suspense>
      <main>{children}</main>
      <Footer />
    </SiteFrame>
  );
}
