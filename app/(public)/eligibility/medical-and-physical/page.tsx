import type { Metadata } from "next";
import Link from "next/link";

import { FindYourFit } from "@/components/site/FindYourFit";
import { ApplyStrip } from "@/components/eligibility/ApplyStrip";
import { DaySteps } from "@/components/eligibility/DaySteps";
import { EligibilityShell } from "@/components/eligibility/EligibilityShell";
import { RequirementGroup } from "@/components/eligibility/RequirementGroup";
import { StageCards } from "@/components/eligibility/StageCards";
import { StandardsByTrack } from "@/components/eligibility/StandardsByTrack";
import { FITNESS_ITEMS, MEDICAL_ITEMS, PREPARE_ITEMS } from "@/components/eligibility/fitness";

export const metadata: Metadata = { title: "Medical and Physical | ATM Join" };

export default function FitnessAndMedicalPage() {
  return (
    <>
      <EligibilityShell
        title="Medical and Physical"
        intro="Every applicant has a medical examination and a physical fitness test. See what to expect and how to get ready."
        current="/eligibility/medical-and-physical"
      >

        <StageCards />

        <div className="mt-8">
          <RequirementGroup
            group={{ id: "medical", title: "Medical examination", items: MEDICAL_ITEMS }}
          />
          <RequirementGroup
            group={{ id: "fitness", title: "Physical fitness test", items: FITNESS_ITEMS }}
          />
        </div>

        <StandardsByTrack />

        <RequirementGroup
          group={{ id: "prepare", title: "How to prepare", items: PREPARE_ITEMS }}
          variant="advice"
        />

        <DaySteps />

        <section className="border-t border-(--line) py-8">
          <h2 className="font-(family-name:--font-rajdhani) text-3xl font-bold uppercase leading-none tracking-tight sm:text-4xl">
            If you do not pass
          </h2>
          <p className="mt-3 max-w-xl text-(--muted)">
            If you do not pass, your application ends at that stage, and you can still apply to a later intake. Read the{" "}
            <Link href="/guide/faq" className="nd-sub font-semibold text-(--fg)">
              FAQ
            </Link>{" "}
            or{" "}
            <Link href="/guide/contact" className="nd-sub font-semibold text-(--fg)">
              contact us
            </Link>{" "}
            if you have questions.
          </p>
        </section>
      </EligibilityShell>

      <ApplyStrip />
      <FindYourFit />
    </>
  );
}
