// Guardrail policy for every Claude session in this repo: developers' Claude Code and the build agent.
// Pure functions so they can be unit-tested (scripts/hook-policy.test.ts). Enforced by guard.mjs (PreToolUse).
import path from "node:path";

/** Paths only people may change. Patterns are relative to the repo root. */
export const PROTECTED_PATHS = [
  /^\.github\//,
  /^\.claude\//,
  /^CLAUDE\.md$/,
  /^src\/lib\/auth\.ts$/,
  /^drizzle\/(?!\d{4}_[a-z0-9_]+\.sql$)/, // generated migrations may be added; meta and others are protected
  /^kb\/README\.md$/,
  /^\.env/,
  /^package(-lock)?\.json$/,
  /^allowed-deps\.json$/,
  /^node_modules\//,
  /^\.git\//,
];

/** Commands the agent may run. Anything else is denied. Each segment of a compound command is checked. */
const ALLOWED_COMMANDS = [
  /^npm run (verify|lint|typecheck|test|build|e2e|kb:check|format|format:check|db:generate)(\s|$)/,
  /^npm (test|run test)(\s|$)/,
  /^npx (vitest|playwright test|prettier|eslint|tsc|drizzle-kit generate|next typegen)(\s|$)/,
  /^git (status|diff|log|show|ls-files|blame)(\s|$)/,
  /^(ls|cat|head|tail|wc|grep|rg|find|sort|uniq|diff|pwd|echo|true|test|which)(\s|$)/,
  /^sed -n /,
  /^node -e /,
  /^mkdir -p (src|e2e|kb)\//,
];

/** Never allowed, even inside an allowed command. */
const FORBIDDEN_FRAGMENTS = [
  /\bgit\s+(push|commit|reset|checkout|rebase|merge|tag|remote|config|clean|stash)\b/,
  /\bgh\s/,
  /\b(curl|wget|nc|ssh|scp)\b/,
  /\bnpm\s+(i|install|add|uninstall|remove|publish|update|ci)\b/,
  /\bsudo\b/,
  /\bprintenv\b/,
  /(^|[;&|(]\s*)env(\s|$)/,
  /process\.env/,
  /(^|[\s=:"'])\.env\b/,
  /(^|[\s=:"'])(~|\/(?!dev\/null)|\.\.\/)/, // absolute, home-relative and parent paths: stay inside the repo
  /--no-verify/,
  /\brm\s+-[a-z]*r/,
  /\bchmod\b|\bchown\b/,
  /\.claude\/|\.github\//,
];

/** Secrets that must never be written into the repo. */
const SECRET_PATTERNS = [
  /sk-ant-[A-Za-z0-9_-]{10,}/,
  /gh[pousr]_[A-Za-z0-9]{20,}/,
  /github_pat_[A-Za-z0-9_]{20,}/,
  /AKIA[0-9A-Z]{16}/,
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  /xox[abpr]-[A-Za-z0-9-]{10,}/,
  /pa-[A-Za-z0-9_-]{30,}/, // Voyage AI
];

const EDIT_TOOLS = new Set(["Edit", "Write", "MultiEdit", "NotebookEdit"]);

/** @returns {{ allow: true } | { allow: false, reason: string }} */
export function evaluateToolUse(toolName, toolInput, projectDir) {
  if (EDIT_TOOLS.has(toolName)) {
    const filePath = toolInput?.file_path ?? toolInput?.notebook_path;
    if (typeof filePath !== "string") return deny("Edit without a file path.");
    const rel = toRepoPath(filePath, projectDir);
    if (rel === null) return deny(`${filePath} is outside the repository.`);
    const protectedMatch = PROTECTED_PATHS.find((p) => p.test(rel));
    if (protectedMatch) {
      return deny(
        `${rel} is a protected path that only people change (see CLAUDE.md "Never"). ` +
          `If the story needs it, stop and report it as a blocker.`,
      );
    }
    const content = [toolInput.content, toolInput.new_string, ...(toolInput.edits ?? []).map((e) => e.new_string)]
      .filter((v) => typeof v === "string")
      .join("\n");
    if (SECRET_PATTERNS.some((p) => p.test(content))) {
      return deny(`Refusing to write what looks like a secret into ${rel}.`);
    }
    return { allow: true };
  }

  if (toolName === "Bash") {
    const command = String(toolInput?.command ?? "").trim();
    if (!command) return deny("Empty command.");
    const forbidden = FORBIDDEN_FRAGMENTS.find((p) => p.test(command));
    if (forbidden) return deny(`Command not allowed for the agent: ${command}`);
    for (const segment of splitCommand(command)) {
      if (!ALLOWED_COMMANDS.some((p) => p.test(segment))) {
        return deny(
          `"${segment}" is not on the allowed command list. Use npm scripts (verify, test, build, e2e), ` +
            `npx vitest/playwright/prettier/eslint, read-only git, or file-inspection commands.`,
        );
      }
    }
    return { allow: true };
  }

  if (toolName === "Read" || toolName === "Grep" || toolName === "Glob") {
    const target = toolInput?.file_path ?? toolInput?.path;
    if (typeof target !== "string") return { allow: true }; // defaults to the project directory
    const rel = toRepoPath(target, projectDir);
    if (rel === null) return deny(`${target} is outside the repository.`);
    if (/^\.env/.test(rel)) return deny("Environment files are not readable by the agent.");
    return { allow: true };
  }

  if (toolName === "WebFetch" || toolName === "WebSearch") {
    return deny("Network access is not allowed for the build agent. Use the knowledge base in kb/.");
  }

  return { allow: true };
}

/** Splits on ;, &&, || and pipes, ignoring separators inside quotes. */
export function splitCommand(command) {
  const segments = [];
  let current = "";
  let quote = null;
  for (let i = 0; i < command.length; i++) {
    const ch = command[i];
    if (quote) {
      if (ch === quote) quote = null;
      current += ch;
      continue;
    }
    if (ch === "'" || ch === '"') {
      quote = ch;
      current += ch;
      continue;
    }
    const two = command.slice(i, i + 2);
    if (two === "&&" || two === "||") {
      segments.push(current);
      current = "";
      i++;
      continue;
    }
    if (ch === ";" || ch === "|" || ch === "\n") {
      segments.push(current);
      current = "";
      continue;
    }
    current += ch;
  }
  segments.push(current);
  return segments
    .map((s) => s.trim().replace(/^\(+|\)+$/g, "").replace(/\s*[12]?>\s*\/dev\/null\s*$/, "").replace(/\s*2>&1\s*$/, ""))
    .filter(Boolean)
    .map((s) => s.replace(/^cd\s+\S+\s*$/, "true"));
}

export function toRepoPath(filePath, projectDir) {
  const abs = path.resolve(projectDir, filePath);
  const rel = path.relative(projectDir, abs);
  if (rel.startsWith("..") || path.isAbsolute(rel)) return null;
  return rel.split(path.sep).join("/");
}

function deny(reason) {
  return { allow: false, reason };
}
