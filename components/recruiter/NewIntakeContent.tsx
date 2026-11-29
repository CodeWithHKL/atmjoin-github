import { connection } from "next/server";
import { malaysiaToday } from "@/lib/clock";
import { NO_FIELD_LOCKS } from "@/lib/intake-rules";
import { messages } from "@/lib/messages/en";
import { IntakeForm } from "./IntakeForm";
import { defaultIntakeInput, toFormValues } from "./intake-form-values";
import { RecruiterPage } from "./RecruiterPage";

const text = messages.recruiter.form;

export async function NewIntakeContent() {
  // Today's date seeds the open and close dates, so this is read per request
  await connection();
  return (
    <RecruiterPage
      title={text.createTitle}
      intro={text.createIntro}
      breadcrumbs={[
        { label: messages.recruiter.intakes.title, href: "/recruiter/intakes" },
        { label: text.createTitle },
      ]}
    >
      <IntakeForm
        mode="create"
        initial={toFormValues(defaultIntakeInput(malaysiaToday()))}
        initialRequirements={[]}
        locks={NO_FIELD_LOCKS}
      />
    </RecruiterPage>
  );
}
