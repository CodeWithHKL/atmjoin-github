import Image from "next/image";
import { branchContent } from "@/components/careers/intakes";
import type { Branch } from "@/generated/prisma/enums";
import { messages } from "@/lib/messages/en";
import type { BranchMetrics } from "@/lib/queries/admin";
import { CountList } from "./CountList";

const text = messages.admin.metrics;

export function BranchNumbers({ branch, data }: { branch: Branch; data: BranchMetrics }) {
  const { logo } = branchContent(branch);
  return (
    <section className="border border-(--line) p-6">
      <h3 className="flex items-center gap-3 font-(family-name:--font-rajdhani) text-2xl font-bold uppercase tracking-tight">
        {/* Decorative: the branch name follows in text */}
        <Image
          src={logo.src}
          alt=""
          width={logo.width}
          height={logo.height}
          className="h-10 w-auto"
        />
        {messages.admin.branch[branch]}
      </h3>
      <div className="mt-4 space-y-6">
        <CountList
          title={text.intakes}
          rows={Object.entries(data.intakesByStatus).map(([status, count]) => [
            text.intakeStatus[status as keyof typeof text.intakeStatus],
            count,
          ])}
        />
        <CountList
          title={text.applications}
          rows={Object.entries(data.applicationsByStatus).map(([status, count]) => [
            text.applicationStatus[status as keyof typeof text.applicationStatus],
            count,
          ])}
        />
        <CountList
          title={text.inProgress}
          rows={Object.entries(data.inProgressByStage).map(([stage, count]) => [
            messages.stage[stage as keyof typeof messages.stage],
            count,
          ])}
        />
        <CountList
          title={text.offers}
          rows={Object.entries(data.offers).map(([state, count]) => [
            text.offerState[state as keyof typeof text.offerState],
            count,
          ])}
        />
      </div>
    </section>
  );
}
