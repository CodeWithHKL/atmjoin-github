import { connection } from "next/server";
import { PortalPage } from "@/components/portal/PortalPage";
import { messages } from "@/lib/messages/en";
import { DocumentsList } from "./DocumentsList";

const text = messages.documents;

export async function DocumentsContent() {
  await connection();
  return (
    <PortalPage
      title={text.title}
      intro={text.intro}
      info={text.info}
      notApplicant={messages.notApplicant}
    >
      <DocumentsList />
    </PortalPage>
  );
}
