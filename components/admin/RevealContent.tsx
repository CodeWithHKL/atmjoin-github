import { connection } from "next/server";
import { messages } from "@/lib/messages/en";
import { AdminPage } from "./AdminPage";
import { RevealForm } from "./RevealForm";

const text = messages.admin.reveal;

export async function RevealContent() {
  await connection();
  return (
    <AdminPage active="reveal" title={text.title} intro={text.intro}>
      <RevealForm />
    </AdminPage>
  );
}
