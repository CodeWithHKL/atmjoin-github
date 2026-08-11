import { execFileSync } from "node:child_process";

interface OpenIntake {
  id: string;
  code: string;
  title: string;
}

const run = (...args: string[]) =>
  execFileSync("npx", ["tsx", "tests/e2e/open-intake-cli.ts", ...args], {
    encoding: "utf8",
    shell: true,
  });

// A published Army enlistment intake that is open today, made directly in the dev database
export function createOpenIntake(): OpenIntake {
  return JSON.parse(run("create").trim().split("\n").pop() ?? "") as OpenIntake;
}

// Completed intakes are not public, so a finished test leaves nothing in the public lists
export function retireIntake(id: string): void {
  run("retire", id);
}
