import { Suspense } from "react";
import { SessionNavbar } from "./SessionNavbar";
import { SiteNavbar } from "./SiteNavbar";

// The page body stays static; only the navbar waits for the session, and shows the signed-out navbar until then.
// On routes whose path is only known per request (such as an intake code) the navbar reads the path at request
// time too, so the signed-out fallback needs its own boundary.
export function SiteHeader() {
  return (
    <Suspense
      fallback={
        <Suspense fallback={null}>
          <SiteNavbar role={null} />
        </Suspense>
      }
    >
      <SessionNavbar />
    </Suspense>
  );
}
