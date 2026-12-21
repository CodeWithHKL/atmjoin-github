import { it } from "vitest";
import { PANEL_SETS } from "./panel-cohort";
import { fillCurrentStage } from "./panel-fill";

// Enters the generated applicants' results at the current stage. Applicants who signed up by hand are left pending.
// Run with: npm run demo:fill (or demo:fill:rehearsal)
it.each(Object.values(PANEL_SETS))("fills the $key intake", async (set) => {
  const report = await fillCurrentStage(set, set.liveTitle);
  if (report.stage === "FINISHED") {
    console.log(`\n${set.liveTitle}: every stage is finalized, nothing to fill.\n`);
    return;
  }
  const left = report.leftForRecruiter.map(({ fullName, code }) => `  - ${fullName} (${code})`);
  console.log(
    [
      "",
      `${set.liveTitle}, ${report.stage}: ${report.filled} results entered.`,
      left.length > 0 ? `Left for you to enter by hand (${left.length}):` : "Nobody is left to enter by hand.",
      ...left,
      "",
    ].join("\n"),
  );
});
