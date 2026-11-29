import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { CalendarDays, MapPin } from "lucide-react";
import { toIntake } from "@/components/careers/intakes";
import { ApplyPanel } from "@/components/careers/ApplyPanel";
import { IntakeCriteria } from "@/components/careers/IntakeCriteria";
import { IntakeNeeds } from "@/components/careers/IntakeNeeds";
import { IntakeSchedule } from "@/components/careers/IntakeSchedule";
import { FindYourFit } from "@/components/site/FindYourFit";
import { malaysiaNow } from "@/lib/clock";
import { messages } from "@/lib/messages/en";
import { getApplyPanelState, getPublicIntakeDetail } from "@/lib/queries/intake-detail";

const text = messages.intakeDetail;

// Read at request time: the open/closed state and days left depend on today's date
export async function IntakeDetailContent({ params }: { params: Promise<{ code: string }> }) {
  await connection();
  const { code } = await params;
  const detail = await getPublicIntakeDetail(code);
  if (!detail) notFound();

  const card = toIntake(detail, malaysiaNow());
  const applyState = await getApplyPanelState(detail.id);

  return (
    <>
      <section className="border-b border-(--band-edge) bg-(--band) px-6 py-16 text-(--on-dark) sm:px-8 sm:py-20 lg:px-12">
        <div className="mx-auto max-w-7xl">
          <nav aria-label="Breadcrumb" className="text-sm text-(--on-dark)/70">
            <ol className="flex flex-wrap items-center gap-2">
              <li>
                <Link href="/" className="nd-sub hover:text-(--on-dark)">
                  {text.crumbHome}
                </Link>
              </li>
              <li aria-hidden>/</li>
              <li>
                <Link href="/careers" className="nd-sub hover:text-(--on-dark)">
                  {text.crumbCareers}
                </Link>
              </li>
              <li aria-hidden>/</li>
              <li>
                <Link href="/careers/intakes" className="nd-sub hover:text-(--on-dark)">
                  {text.crumbIntakes}
                </Link>
              </li>
              <li aria-hidden>/</li>
              <li aria-current="page" className="text-(--on-dark)">
                {card.title}
              </li>
            </ol>
          </nav>
          <div className="mt-6 flex flex-wrap items-center gap-4">
            <Image
              src={card.logo.src}
              alt=""
              width={card.logo.width}
              height={card.logo.height}
              className="h-14 w-auto"
            />
            <span className="font-semibold">{card.branch}</span>
            <span className="bg-(--accent) px-2.5 py-1 font-(family-name:--font-rajdhani) text-xs font-bold uppercase tracking-widest text-(--on-accent)">
              {card.track}
            </span>
          </div>
          <h1 className="mt-4 font-(family-name:--font-rajdhani) text-4xl font-bold uppercase leading-none tracking-tight sm:text-6xl lg:text-7xl">
            {card.title}
          </h1>
          <ul className="mt-6 flex flex-wrap gap-x-8 gap-y-3 text-base sm:text-lg">
            <li className="flex items-center gap-2">
              <MapPin size={18} aria-hidden />
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(detail.location)}`}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={text.mapLink(detail.location)}
                className="underline underline-offset-4 hover:opacity-80"
              >
                {detail.location}
              </a>
            </li>
            <li className="flex items-center gap-2">
              <CalendarDays size={18} aria-hidden />
              {card.dates}
            </li>
<li className="font-semibold">{card.timeLabel}</li>
          </ul>
        </div>
      </section>

      <section className="px-6 py-12 sm:px-8 lg:px-12 lg:py-16">
        <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[1fr_22rem]">
          <div className="space-y-12">
            <IntakeCriteria detail={detail} />
            <IntakeNeeds requirements={detail.requirements} />
            <IntakeSchedule schedule={detail.schedule} />
          </div>
          <aside>
            <ApplyPanel
              intakeId={detail.id}
              intake={{
                code: detail.code,
                title: detail.title,
                branch: detail.branch,
                track: detail.track,
                location: detail.location,
                closesAt: detail.closesAt,
              }}
              hasRequirements={detail.requirements.length > 0}
              visibility={detail.visibility}
              opensAt={detail.opensAt}
              state={applyState}
            />
          </aside>
        </div>
      </section>

      <FindYourFit />
    </>
  );
}
