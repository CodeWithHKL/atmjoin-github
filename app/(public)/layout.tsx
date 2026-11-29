import { Footer } from "@/components/site/Footer";
import { SiteFrame } from "@/components/site/SiteFrame";
import { SiteHeader } from "@/components/site/SiteHeader";
import { MAIN_CONTENT_ID } from "@/components/site/SkipLink";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <SiteFrame>
      <SiteHeader />
      <main id={MAIN_CONTENT_ID} tabIndex={-1}>
        {children}
      </main>
      <Footer />
    </SiteFrame>
  );
}
