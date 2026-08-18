import { connection } from "next/server";
import { messages } from "@/lib/messages/en";
import { getAdminSettings } from "@/lib/queries/admin";
import { AdminPage } from "./AdminPage";
import { CapForm } from "./CapForm";

const text = messages.admin.settings;

export async function SettingsContent() {
  await connection();
  return (
    <AdminPage active="settings" title={text.title} intro={text.intro}>
      <SettingsBody />
    </AdminPage>
  );
}

async function SettingsBody() {
  const settings = await getAdminSettings();
  return (
    <section className="max-w-2xl border border-(--line) p-6">
      <h2 className="font-(family-name:--font-rajdhani) text-2xl font-bold uppercase tracking-tight">
        {text.capTitle}
      </h2>
      <p className="mt-2 text-(--muted)">{text.capHelp}</p>
      {settings.applicationCapIsDefault && (
        <p className="mt-2 text-sm text-(--muted)">{text.capDefault}</p>
      )}
      <div className="mt-4">
        <CapForm initial={settings.applicationCap} />
      </div>
    </section>
  );
}
