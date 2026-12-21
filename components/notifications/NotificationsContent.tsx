import { connection } from "next/server";
import { FilterChips } from "@/components/portal/FilterChips";
import { PageNav } from "@/components/portal/PageNav";
import { PortalPage } from "@/components/portal/PortalPage";
import { messages } from "@/lib/messages/en";
import { listMyAnnouncements } from "@/lib/queries/announcements";
import { listMyNotifications } from "@/lib/queries/notifications";
import { AnnouncementItem } from "./AnnouncementItem";
import { describeNotification, formatWhen } from "./describe";
import { MarkAllReadButton, MarkReadButton } from "./ReadButtons";

const text = messages.notifications;

type Params = { [key: string]: string | string[] | undefined };
type View = "all" | "unread" | "announcements";

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);

const VIEWS: { id: View; label: string }[] = [
  { id: "all", label: text.all },
  { id: "unread", label: text.unread },
  { id: "announcements", label: text.announcementsTitle },
];

const hrefFor = (view: View, page: number) => {
  const params = new URLSearchParams();
  if (view !== "all") params.set("view", view);
  if (page > 1) params.set("page", String(page));
  const query = params.toString();
  return query ? `/notifications?${query}` : "/notifications";
};

export async function NotificationsContent({ searchParams }: { searchParams: Promise<Params> }) {
  await connection();
  const params = await searchParams;
  const view = VIEWS.find((option) => option.id === first(params.view))?.id ?? "all";

  return (
    <PortalPage title={text.title} intro={text.intro} notApplicant={messages.notApplicant}>
      <FilterChips
        label={text.filterLabel}
        hideLabel
        options={VIEWS}
        activeId={view}
        hrefFor={(id) => hrefFor(id as View, 1)}
      />
      <div className="mt-8">
        {view === "announcements" ? (
          <AnnouncementList page={first(params.page)} />
        ) : (
          <NotificationList view={view} page={first(params.page)} />
        )}
      </div>
    </PortalPage>
  );
}

async function NotificationList({ view, page }: { view: View; page: string | undefined }) {
  const result = await listMyNotifications({ unreadOnly: view === "unread", page });
  const hasUnread = result.items.some((item) => !item.read);

  if (result.total === 0) {
    return <p className="text-(--muted)">{view === "unread" ? text.emptyUnread : text.empty}</p>;
  }
  return (
    <>
      {hasUnread && (
        <div className="mb-4">
          <MarkAllReadButton />
        </div>
      )}
      <ul className="divide-y divide-(--line) border-y border-(--line)">
        {result.items.map((item) => (
          <li
            key={item.id}
            className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2 py-4"
          >
            {item.announcement ? (
              <AnnouncementItem
                title={item.announcement.title}
                intakeTitle={item.announcement.intakeTitle}
                body={item.announcement.body}
                when={formatWhen(item.createdAt)}
                unreadNotificationId={item.read ? null : item.id}
              />
            ) : (
              <div>
                <p className={item.read ? "" : "font-semibold"}>
                  {!item.read && (
                    <span className="mr-2 bg-(--accent) px-2 py-0.5 text-xs font-bold uppercase tracking-wider text-(--on-accent)">
                      {text.unreadBadge}
                    </span>
                  )}
                  {describeNotification(item.kind, item.params)}
                </p>
                <p className="mt-1 text-sm text-(--muted)">{formatWhen(item.createdAt)}</p>
              </div>
            )}
            {!item.read && !item.announcement && <MarkReadButton notificationId={item.id} />}
          </li>
        ))}
      </ul>
      <PageNav
        page={result.page}
        pageCount={result.pageCount}
        hrefFor={(next) => hrefFor(view, next)}
      />
    </>
  );
}

// Includes announcements posted before the applicant applied, which have no notification
async function AnnouncementList({ page }: { page: string | undefined }) {
  const result = await listMyAnnouncements({ page });
  if (result.total === 0) return <p className="text-(--muted)">{text.announcementsEmpty}</p>;
  return (
    <>
      <ul className="divide-y divide-(--line) border-y border-(--line)">
        {result.items.map((announcement) => (
          <li key={announcement.id} className="flex py-4">
            <AnnouncementItem
              title={announcement.title}
              intakeTitle={announcement.intakeTitle}
              body={announcement.body}
              when={formatWhen(announcement.createdAt)}
              unreadNotificationId={announcement.unreadNotificationId}
            />
          </li>
        ))}
      </ul>
      <PageNav
        page={result.page}
        pageCount={result.pageCount}
        hrefFor={(next) => hrefFor("announcements", next)}
      />
    </>
  );
}
