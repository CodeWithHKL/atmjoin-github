import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { FindYourFit } from "@/components/site/FindYourFit";
import { BranchSection } from "@/components/branches/BranchSection";
import { BranchCompare } from "@/components/branches/BranchCompare";
import { BRANCHES } from "@/components/branches/data";
import { TriptychBackdrop } from "@/components/site/TriptychBackdrop";
import { RevealHeading } from "@/components/site/RevealHeading";

export const metadata: Metadata = { title: "Branches | ATM Join" };

export default function BranchesPage() {
  return (
    <>
      <section className="relative isolate overflow-hidden border-b border-(--band-edge) bg-(--band) px-6 py-16 text-(--on-dark) sm:px-8 sm:py-20 lg:px-12">
        <TriptychBackdrop
          tone="band"
          panels={[
            { src: "/bands/branches-army.jpg", focus: "25% 40%" },
            { src: "/bands/branches-navy.jpg", focus: "80% 40%" },
            { src: "/bands/branches-air-force.jpg", focus: "55% 40%" },
          ]}
        />
        <div className="mx-auto max-w-7xl">
          <nav aria-label="Breadcrumb" className="text-sm text-(--on-dark)/70">
            <ol className="flex items-center gap-2">
              <li>
                <Link href="/" className="nd-sub hover:text-(--on-dark)">
                  Home
                </Link>
              </li>
              <li aria-hidden>/</li>
              <li aria-current="page" className="text-(--on-dark)">
                Branches
              </li>
            </ol>
          </nav>
          <RevealHeading
            as="h1"
            className="mt-6 font-(family-name:--font-rajdhani) text-5xl font-bold uppercase leading-none tracking-tight sm:text-6xl lg:text-7xl"
            text="Branches"
          />
          <p className="mt-4 max-w-2xl text-base text-(--on-dark)/80 sm:text-lg">
            Three services, one mission: defending Malaysia on land, at sea and in the air. Find the
            one that fits you.
          </p>
        </div>
      </section>

      <div className="grid grid-cols-3 md:grid-cols-4" aria-label="Armed forces emblems">
        <div className="col-span-3 flex h-32 items-center justify-center bg-(--accent) sm:h-40 md:col-span-1">
          <Image
            src="/ATM_Logo.png"
            alt="Angkatan Tentera Malaysia"
            width={250}
            height={257}
            className="h-20 w-auto sm:h-24"
          />
        </div>
        {BRANCHES.map((b) => (
          <Link
            key={b.slug}
            href={`/branches/${b.slug}`}
            aria-label={b.name}
            className="flex h-32 items-center justify-center transition-[filter] hover:brightness-110 sm:h-40"
            style={{ backgroundColor: b.accent }}
          >
            <Image
              src={b.logo.src}
              alt=""
              width={b.logo.width}
              height={b.logo.height}
              className="h-20 w-auto sm:h-24"
            />
          </Link>
        ))}
      </div>

      {BRANCHES.map((b, i) => (
        <BranchSection key={b.slug} branch={b} flip={i % 2 === 1} />
      ))}
      <BranchCompare />
      <FindYourFit />
    </>
  );
}
