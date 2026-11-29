import { Suspense } from "react";
import { SessionNavbar } from "./SessionNavbar";
import { SiteNavbar, type NavbarVariant } from "./SiteNavbar";

// The page body stays static; only the navbar waits for the session, and shows the signed-out navbar until then.
// On routes whose path is only known per request (such as an intake code) the navbar reads the path at request
// time too, so the signed-out fallback needs its own boundary. On staff pages the fallback is the bare bar (logo and
// theme only), so the public menu never flashes before the role's own menu.
export function SiteHeader({ variant = "public" }: { variant?: NavbarVariant }) {
  return (
    <Suspense
      fallback={
        <Suspense fallback={null}>
          <SiteNavbar role={null} variant={variant} />
        </Suspense>
      }
    >
      <SessionNavbar variant={variant} />
    </Suspense>
  );
}
