import { HeadingWithInfo } from "@/components/portal/HeadingWithInfo";
import { messages } from "@/lib/messages/en";
import { trackEducationRule } from "@/lib/track-rules";
import type { IntakeDetail } from "@/lib/queries/intake-detail";

const text = messages.intakeDetail;

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-wrap justify-between gap-x-6 gap-y-1 border-b border-(--line) py-3">
      <dt className="text-(--muted)">{label}</dt>
      <dd className="font-semibold">{value}</dd>
    </div>
  );
}

function Heading({ title, info }: { title: string; info?: string }) {
  const heading = (
    <h2 className="font-(family-name:--font-rajdhani) text-3xl font-bold uppercase leading-none tracking-tight sm:text-4xl">
      {title}
    </h2>
  );
  return (
    <header className="mb-4 max-w-2xl">
      {info ? (
        <HeadingWithInfo topic={title} info={info}>
          {heading}
        </HeadingWithInfo>
      ) : (
        heading
      )}
    </header>
  );
}

// Everything here is the intake's own data; only whether a CGPA applies comes from the track
export function IntakeCriteria({ detail }: { detail: IntakeDetail }) {
  const usesCgpa = trackEducationRule(detail.track).requiresCgpa;
  return (
    <>
      <div>
        <Heading title={text.requirementsTitle} info={text.requirementsInfo} />
        <dl>
          <Row label={text.citizenLabel} value={text.citizenValue} />
          <Row label={text.ageLabel} value={text.age(detail.ageMin, detail.ageMax)} />
          <Row label={text.educationLabel} value={messages.education[detail.minEducation]} />
          <Row
            label={text.cgpaLabel}
            value={usesCgpa && detail.minCgpa !== null ? detail.minCgpa.toFixed(2) : text.cgpaNone}
          />
          <Row label={text.aptitudeLabel} value={String(detail.aptitudePassScore)} />
          <Row label={text.heightLabel} value={`${detail.minHeightCm} cm`} />
          <Row
            label={text.bmiLabel}
            value={`${detail.bmiMin.toFixed(1)} to ${detail.bmiMax.toFixed(1)}`}
          />
        </dl>
      </div>

      <div>
        <Heading title={text.physicalTitle} />
        <div className="grid gap-6 sm:grid-cols-2">
          {detail.benchmarks.map((benchmark) => (
            <div key={benchmark.gender} className="border border-(--line) p-5">
              <h3 className="font-(family-name:--font-rajdhani) text-xl font-bold uppercase tracking-wide">
                {messages.gender[benchmark.gender]}
              </h3>
              <dl className="mt-2">
                <Row label={text.runLabel} value={messages.runTime(benchmark.maxRunSeconds)} />
                <Row label={text.pushUpsLabel} value={String(benchmark.minPushUps)} />
                <Row label={text.sitUpsLabel} value={String(benchmark.minSitUps)} />
              </dl>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
