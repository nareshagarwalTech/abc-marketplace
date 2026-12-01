#!/usr/bin/env node
// PostToolUse hook: lints the file Claude just edited and feeds problems straight back (exit 2),
// so mistakes are fixed while the context is fresh instead of at the end.
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const input = JSON.parse(fs.readFileSync(0, "utf8") || "{}");
const filePath = input.tool_input?.file_path;
const projectDir = process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd();
if (typeof filePath !== "string" || !/\.(ts|tsx|mjs)$/.test(filePath)) process.exit(0);

const rel = path.relative(projectDir, path.resolve(projectDir, filePath));
if (rel.startsWith("..")) process.exit(0);

const result = spawnSync("npx", ["eslint", "--max-warnings=0", rel], {
  cwd: projectDir,
  encoding: "utf8",
  timeout: 60_000,
});
if (result.status !== 0 && result.status !== null) {
  process.stderr.write(`ESLint found problems in ${rel}. Fix them:\n${result.stdout}${result.stderr}`);
  process.exit(2);
}
process.exit(0);
