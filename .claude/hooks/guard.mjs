#!/usr/bin/env node
// PreToolUse hook: blocks protected paths, secrets, network and non-allowlisted commands, and writes every
// decision to the audit log when CDA_AUDIT_LOG is set (the build agent sets it).
// Exit 2 = block; stderr is shown to Claude so it can adjust.
import fs from "node:fs";
import { evaluateToolUse } from "./policy.mjs";

const input = JSON.parse(fs.readFileSync(0, "utf8") || "{}");
const projectDir = process.env.CLAUDE_PROJECT_DIR || input.cwd || process.cwd();
const decision = evaluateToolUse(input.tool_name, input.tool_input, projectDir);

if (process.env.CDA_AUDIT_LOG) {
  const entry = {
    at: new Date().toISOString(),
    tool: input.tool_name,
    target: input.tool_input?.file_path ?? input.tool_input?.command ?? input.tool_input?.pattern ?? null,
    allowed: decision.allow,
    reason: decision.allow ? undefined : decision.reason,
  };
  fs.appendFileSync(process.env.CDA_AUDIT_LOG, JSON.stringify(entry) + "\n");
}

if (!decision.allow) {
  process.stderr.write(`Blocked by repository guardrails: ${decision.reason}\n`);
  process.exit(2);
}
process.exit(0);
