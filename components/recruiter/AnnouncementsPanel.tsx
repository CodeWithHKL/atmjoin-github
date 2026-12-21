import { connection } from "next/server";
import { formatWhen } from "@/components/notifications/describe";
import { PageNav } from "@/components/portal/PageNav";
import { messages } from "@/lib/messages/en";
import { listIntakeAnnouncements } from "@/lib/queries/announcements";
import { AnnouncementForm } from "./AnnouncementForm";
import { IntakeWorkspace } from "./IntakeWorkspace";

const text = messages.recruiter.announcements;

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

export async function AnnouncementsPanel({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  await connection();
  const { id } = await params;
  const query = await searchParams;

  return (
    <IntakeWorkspace intakeId={id} active="announcements">
      {async (intake) => {
        const result = await listIntakeAnnouncements(intake.id, { page: first(query.page) });
        const draft = intake.status === "DRAFT";
        return (
          <div className="space-y-10">
            <div>
              <h2 className="font-(family-name:--font-rajdhani) text-3xl font-bold uppercase tracking-tight">
                {text.form}
              </h2>
              <p className="mt-2 max-w-2xl text-(--muted)">
                {draft ? text.draftBlocked : text.intro}
              </p>
              <div className="mt-4">
                <AnnouncementForm intakeId={intake.id} disabled={draft} />
              </div>
            </div>

            {result && result.items.length > 0 ? (
              <div>
                <ul className="space-y-4">
                  {result.items.map((announcement) => (
                    <li key={announcement.id} className="border border-(--line) p-5">
                      <p className="text-sm text-(--muted)">{formatWhen(announcement.createdAt)}</p>
                      <h3 className="font-(family-name:--font-rajdhani) text-xl font-bold uppercase tracking-tight wrap-anywhere">
                        {announcement.title}
                      </h3>
                      <p className="mt-1 whitespace-pre-line wrap-anywhere">{announcement.body}</p>
                    </li>
                  ))}
                </ul>
                <PageNav
                  page={result.page}
                  pageCount={result.pageCount}
                  hrefFor={(page) =>
                    `/recruiter/intakes/${intake.id}/announcements${page > 1 ? `?page=${page}` : ""}`
                  }
                />
              </div>
            ) : (
              <p className="text-(--muted)">{text.empty}</p>
            )}
          </div>
        );
      }}
    </IntakeWorkspace>
  );
}
