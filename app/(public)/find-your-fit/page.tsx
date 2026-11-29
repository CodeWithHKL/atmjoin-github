import type { Metadata } from "next";
import { connection } from "next/server";
import { FitQuiz } from "@/components/fit/FitQuiz";
import { countOpenIntakes, type OpenIntakeCounts } from "@/lib/queries/intakes";

export const metadata: Metadata = { title: "Find your fit | ATM Join" };

// Open intakes change with the clock, so they are read per request. The quiz does not wait for them: the
// promise goes to the browser and only the result's "open now" line waits on it.
async function loadOpenCounts(): Promise<OpenIntakeCounts | null> {
  await connection();
  try {
    return await countOpenIntakes();
  } catch {
    // The quiz still works without the database; the result then links to the full list instead.
    return null;
  }
}

export default function FindYourFitPage() {
  return <FitQuiz openCounts={loadOpenCounts()} />;
}
