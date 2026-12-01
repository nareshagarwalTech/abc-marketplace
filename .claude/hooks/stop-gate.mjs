#!/usr/bin/env node
// Stop hook for build-agent runs only (CDA_AGENT_RUN=1): the agent cannot finish while `npm run verify` fails.
// It gets one push-back with the failure output; the orchestrator re-checks everything independently afterwards.
// Developers' interactive sessions are not affected.
import { spawnSync } from "node:child_process";
import fs from "node:fs";

if (process.env.CDA_AGENT_RUN !== "1") process.exit(0);

const input = JSON.parse(fs.readFileSync(0, "utf8") || "{}");
if (input.stop_hook_active) process.exit(0); // already pushed back once: let it stop and report

const projectDir = process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd();
const result = spawnSync("npm", ["run", "verify"], { cwd: projectDir, encoding: "utf8", timeout: 300_000 });
if (result.status !== 0) {
  const tail = `${result.stdout}\n${result.stderr}`.split("\n").slice(-60).join("\n");
  process.stderr.write(
    `npm run verify is failing, so the work is not done. Fix the cause (not the tests), ` +
      `or if you cannot, finish with a report that says so and explains why.\n\n${tail}`,
  );
  process.exit(2);
}
process.exit(0);
