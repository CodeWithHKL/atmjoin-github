import { Footer } from "@/components/site/Footer";
import { SiteFrame } from "@/components/site/SiteFrame";
import { SiteHeader } from "@/components/site/SiteHeader";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <SiteFrame>
      <SiteHeader />
      <main>{children}</main>
      <Footer />
    </SiteFrame>
  );
}
