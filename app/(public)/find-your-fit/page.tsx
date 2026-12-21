import type { Metadata } from "next";
import { connection } from "next/server";
import { FitQuiz } from "@/components/fit/FitQuiz";
import type { OpenIntake } from "@/lib/fit";
import { listOpenIntakeCriteria } from "@/lib/queries/intakes";

export const metadata: Metadata = { title: "Find your fit | ATM Join" };

// Open intakes change with the clock, so they are read per request. The promise
// is passed to the browser so the quiz does not wait for it. Answers are matched there and never sent to the server.
async function loadOpenIntakes(): Promise<OpenIntake[] | null> {
  await connection();
  try {
    return await listOpenIntakeCriteria();
  } catch {
    // The quiz still works without the database; the result then links to the full list instead.
    return null;
  }
}

export default function FindYourFitPage() {
  return <FitQuiz openIntakes={loadOpenIntakes()} />;
}
