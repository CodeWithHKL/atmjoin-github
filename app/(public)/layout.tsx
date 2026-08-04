import { SiteNavbar } from "@/components/site/SiteNavbar";

// Session wiring comes with login: until then every visitor sees the signed-out navbar.
export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return <SiteNavbar role={null}>{children}</SiteNavbar>;
}
