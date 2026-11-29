import type { Metadata } from "next";
import { LegalHero } from "@/components/legal/LegalHero";
import { SitemapGroupList } from "@/components/legal/SitemapGroupList";
import { SITEMAP_GROUPS } from "@/components/legal/sitemapData";

export const metadata: Metadata = { title: "Sitemap | ATM Join" };

export default function SitemapPage() {
  return (
    <>
      <LegalHero
        title="Sitemap"
        intro="All the public pages of this site, grouped the same way as the menu."
      />
      <div className="px-6 py-12 sm:px-8 lg:px-12 lg:py-16">
        <div className="mx-auto grid max-w-7xl gap-x-12 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {SITEMAP_GROUPS.map((group) => (
            <SitemapGroupList key={group.label} group={group} />
          ))}
        </div>
      </div>
    </>
  );
}
