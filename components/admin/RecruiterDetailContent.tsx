import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { formatWhen } from "@/components/notifications/describe";
import { getCurrentUser } from "@/lib/auth/authz";
import { messages } from "@/lib/messages/en";
import { getRecruiterDetail } from "@/lib/queries/admin";
import { AdminPage } from "./AdminPage";
import { RecruiterAccountActions } from "./RecruiterAccountActions";
import { RecruiterDetailsForm } from "./RecruiterDetailsForm";
import { ResetRecruiterPasswordForm } from "./ResetRecruiterPasswordForm";

const text = messages.admin.recruiters;

const sectionTitle =
  "font-(family-name:--font-rajdhani) text-2xl font-bold uppercase tracking-tight";

function Facts({ rows }: { rows: { label: string; value: string }[] }) {
  return (
    <dl className="mt-4 border-t border-(--line)">
      {rows.map((row) => (
        <div
          key={row.label}
          className="flex flex-wrap justify-between gap-x-6 gap-y-1 border-b border-(--line) py-3"
        >
          <dt className="text-(--muted)">{row.label}</dt>
          <dd className="font-semibold">{row.value}</dd>
        </div>
      ))}
    </dl>
  );
}

// One recruiter account: who they are, what can be changed, and what they have done lately
export async function RecruiterDetailContent({ params }: { params: Promise<{ userId: string }> }) {
  await connection();
  // The frame turns away anyone else (log in, or "not for you"); load nothing for them
  const viewer = await getCurrentUser();
  if (viewer?.role !== "super_admin") return <AdminPage title={text.title}>{null}</AdminPage>;
  const { userId } = await params;
  const recruiter = await getRecruiterDetail(userId);
  if (!recruiter) notFound();

  return (
    <AdminPage
      title={recruiter.fullName}
      breadcrumbs={[
        { label: text.breadcrumb, href: "/admin/recruiters" },
        { label: recruiter.fullName },
      ]}
    >
      <div className="grid gap-12 lg:grid-cols-2">
        <section aria-labelledby="recruiter-account">
          <h2 id="recruiter-account" className={sectionTitle}>
            {text.accountTitle}
          </h2>
          <Facts
            rows={[
              { label: text.fullName, value: recruiter.fullName },
              { label: text.serviceNumber, value: recruiter.serviceNumber },
              { label: text.email, value: recruiter.email },
              { label: text.branch, value: messages.admin.branch[recruiter.branch] },
              { label: text.status, value: recruiter.active ? text.active : text.inactive },
              { label: text.createdAt, value: formatWhen(recruiter.createdAt) },
              { label: text.passwordSetAt, value: formatWhen(recruiter.passwordSetAt) },
            ]}
          />
        </section>

        <section aria-labelledby="recruiter-work">
          <h2 id="recruiter-work" className={sectionTitle}>
            {text.workTitle}
          </h2>
          <Facts
            rows={[
              { label: text.intakesCreated, value: String(recruiter.intakesCreated) },
              { label: text.resultsEntered, value: String(recruiter.resultsEntered) },
            ]}
          />
        </section>

        <section aria-labelledby="recruiter-manage">
          <h2 id="recruiter-manage" className={sectionTitle}>
            {text.manageTitle}
          </h2>
          <p className="mt-1 mb-4 text-sm text-(--muted)">{text.manageIntro}</p>
          <RecruiterAccountActions
            userId={recruiter.id}
            branch={recruiter.branch}
            active={recruiter.active}
          />
          <h3 className="mt-8 font-bold">{text.editTitle}</h3>
          <p className="mt-1 mb-4 max-w-md text-sm text-(--muted)">{text.editIntro}</p>
          <RecruiterDetailsForm
            userId={recruiter.id}
            fullName={recruiter.fullName}
            serviceNumber={recruiter.serviceNumber}
          />
          <h3 className="mt-8 font-bold">{text.resetTitle}</h3>
          <p className="mt-1 mb-4 max-w-md text-sm text-(--muted)">{text.resetIntro}</p>
          <ResetRecruiterPasswordForm userId={recruiter.id} />
        </section>

        <section aria-labelledby="recruiter-activity">
          <h2 id="recruiter-activity" className={sectionTitle}>
            {text.activityTitle}
          </h2>
          <p className="mt-1 text-sm text-(--muted)">{text.activityIntro}</p>
          {recruiter.recentActivity.length === 0 ? (
            <p className="mt-4 text-(--muted)">{text.noActivity}</p>
          ) : (
            <ul className="mt-4 divide-y divide-(--line) border-y border-(--line) text-sm">
              {recruiter.recentActivity.map((entry) => (
                <li
                  key={entry.id}
                  className="flex flex-wrap justify-between gap-x-4 gap-y-1 py-2.5"
                >
                  <span className="font-semibold">{entry.action}</span>
                  <span className="text-(--muted)">
                    {entry.entityType} · {formatWhen(entry.at)}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <Link
            href={`/admin/audit?q=${encodeURIComponent(recruiter.email)}`}
            className="nd-sub mt-4 inline-block text-sm font-semibold"
          >
            {text.allActivity}
          </Link>
        </section>
      </div>
    </AdminPage>
  );
}
