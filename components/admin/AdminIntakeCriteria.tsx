import { messages } from "@/lib/messages/en";
import type { IntakeDetail } from "@/lib/queries/intake-detail";
import { trackEducationRule } from "@/lib/track-rules";
import { FactList } from "./FactList";

const text = messages.admin.intakes;
const subTitle = "mt-8 font-bold";

// The intake's criteria as stored: eligibility, Medical limits, score weights and the physical benchmarks
export function AdminIntakeCriteria({ detail }: { detail: IntakeDetail }) {
  const usesCgpa = trackEducationRule(detail.track).requiresCgpa;
  return (
    <div>
      <FactList
        rows={[
          { label: text.age, value: text.ageRange(detail.ageMin, detail.ageMax) },
          { label: text.education, value: messages.education[detail.minEducation] },
          {
            label: text.cgpa,
            value: usesCgpa && detail.minCgpa !== null ? detail.minCgpa.toFixed(2) : text.cgpaNone,
          },
          { label: text.aptitude, value: String(detail.aptitudePassScore) },
          { label: text.height, value: `${detail.minHeightCm} cm` },
          { label: text.bmi, value: `${detail.bmiMin.toFixed(1)} to ${detail.bmiMax.toFixed(1)}` },
        ]}
      />
      <h3 className={subTitle}>{text.weightsTitle}</h3>
      <FactList
        rows={(["academic", "aptitude", "physical", "interview"] as const).map((area) => ({
          label: text.weights[area],
          value: `${detail.weights[area]}%`,
        }))}
      />
      <h3 className={subTitle}>{text.benchmarksTitle}</h3>
      <div className="mt-4 grid gap-6 sm:grid-cols-2">
        {detail.benchmarks.map((benchmark) => (
          <div key={benchmark.gender}>
            <p className="text-sm font-bold uppercase tracking-wider text-(--muted)">
              {messages.gender[benchmark.gender]}
            </p>
            <FactList
              rows={[
                { label: text.run, value: messages.runTime(benchmark.maxRunSeconds) },
                { label: text.pushUps, value: String(benchmark.minPushUps) },
                { label: text.sitUps, value: String(benchmark.minSitUps) },
              ]}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
