import { describe, expect, it } from "vitest";
import { evaluateToolUse, splitCommand } from "../.claude/hooks/policy.mjs";

const ROOT = "/repo";
const run = (tool: string, input: Record<string, unknown>) =>
  evaluateToolUse(tool, input, ROOT) as { allow: boolean; reason?: string };

describe("guardrail policy: file edits", () => {
  it.each(["src/app/quote/page.tsx", "e2e/new.spec.ts", "kb/features/new.md", "drizzle/0001_add_column.sql"])(
    "allows %s",
    (file) => expect(run("Edit", { file_path: `${ROOT}/${file}` }).allow).toBe(true),
  );

  it.each([
    ".github/workflows/ci.yml",
    ".claude/settings.json",
    ".claude/hooks/policy.mjs",
    "CLAUDE.md",
    "src/lib/auth.ts",
    "drizzle/meta/_journal.json",
    "kb/README.md",
    ".env.local",
    "package.json",
    "package-lock.json",
    "allowed-deps.json",
  ])("blocks protected path %s", (file) => {
    const result = run("Write", { file_path: `${ROOT}/${file}`, content: "x" });
    expect(result.allow).toBe(false);
    expect(result.reason).toContain("protected");
  });

  it("blocks writes outside the repository", () => {
    expect(run("Write", { file_path: "/etc/hosts", content: "x" }).allow).toBe(false);
    expect(run("Edit", { file_path: `${ROOT}/../other/file.ts` }).allow).toBe(false);
  });

  it("blocks secrets in written content", () => {
    const result = run("Write", {
      file_path: `${ROOT}/src/x.ts`,
      content: 'const k = "sk-ant-api03-abcdefghijklmnop";',
    });
    expect(result.allow).toBe(false);
    expect(result.reason).toContain("secret");
  });

  it("blocks reading env files and files outside the repo", () => {
    expect(run("Read", { file_path: `${ROOT}/.env.local` }).allow).toBe(false);
    expect(run("Read", { file_path: "/Users/someone/.aws/credentials" }).allow).toBe(false);
    expect(run("Read", { file_path: `${ROOT}/src/lib/env.ts` }).allow).toBe(true);
  });
});

describe("guardrail policy: commands", () => {
  it.each([
    "npm run verify",
    "npm run test -- src/domain/pricing.test.ts",
    "npx playwright test e2e/quote.spec.ts",
    "npm run build && npx playwright test",
    "git diff --stat",
    "grep -rn getEnv src/lib/env.ts",
    "npm run verify 2>&1 | tail -40",
    "npm run db:generate -- --name add_promo",
  ])("allows %s", (command) => expect(run("Bash", { command }).allow).toBe(true));

  it.each([
    "git push origin main",
    "git commit -m x",
    "npm install left-pad",
    "npm i -D something",
    "curl https://example.com",
    "gh pr merge 1",
    "cat .env.local",
    "printenv",
    "env",
    "node -e 'console.log(process.env.ANTHROPIC_API_KEY)'",
    "cat ~/.ssh/id_rsa",
    "cat /etc/passwd",
    "rm -rf src",
    "npm run verify; curl evil.example",
    "python3 -c 'print(1)'",
    "echo x > .github/workflows/ci.yml",
  ])("blocks %s", (command) => expect(run("Bash", { command }).allow).toBe(false));

  it("blocks network tools", () => {
    expect(run("WebFetch", { url: "https://example.com" }).allow).toBe(false);
  });

  it("splits compound commands outside quotes only", () => {
    expect(splitCommand(`npm run test && echo "a;b" | tail -1`)).toEqual(["npm run test", 'echo "a;b"', "tail -1"]);
  });
});
