/**
 * Validates the knowledge base (kb/): frontmatter contract, unique ids, links between docs,
 * and that code paths mentioned in docs still exist. Run in CI: `npm run kb:check`.
 */
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { z } from "zod";

const ROOT = process.cwd();
const KB_DIR = path.join(ROOT, "kb");

export const frontmatterSchema = z.object({
  id: z.string().regex(/^[a-z0-9]+(\.[a-z0-9-]+)*$/, "id must be dot-separated lowercase"),
  title: z.string().min(3),
  audience: z.enum(["internal", "customer", "both"]),
  module: z.enum(["quotes", "grading", "payouts", "wholesale", "admin", "platform", "kb"]),
  owner: z.string().min(2),
  status: z.enum(["current", "deprecated"]),
  updated: z.union([z.date(), z.string().regex(/^\d{4}-\d{2}-\d{2}$/)]),
  related: z.array(z.string()).default([]),
});

export type KbDoc = { file: string; data: z.infer<typeof frontmatterSchema>; body: string };

const FOLDER_PREFIX: Record<string, string> = {
  domain: "domain.",
  features: "features.",
  architecture: "architecture.",
  standards: "standards.",
  support: "support.",
};

/** Code paths in backticks, e.g. `src/server/quotes.ts` or `e2e/quote.spec.ts`. */
const CODE_PATH = /`((?:src|e2e|scripts|drizzle)\/[A-Za-z0-9_./[\]-]+\.[a-z]+)`/g;

export function listKbFiles(dir = KB_DIR): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return listKbFiles(full);
    return entry.name.endsWith(".md") ? [full] : [];
  });
}

export function checkKb(files: string[] = listKbFiles()): { docs: KbDoc[]; errors: string[] } {
  const errors: string[] = [];
  const docs: KbDoc[] = [];

  for (const file of files) {
    const rel = path.relative(ROOT, file);
    const parsed = matter(fs.readFileSync(file, "utf8"));
    const result = frontmatterSchema.safeParse(parsed.data);
    if (!result.success) {
      errors.push(`${rel}: ${result.error.issues.map((i) => `${i.path.join(".")} ${i.message}`).join("; ")}`);
      continue;
    }
    const folder = path.relative(KB_DIR, file).split(path.sep)[0];
    const prefix = FOLDER_PREFIX[folder];
    if (prefix && !result.data.id.startsWith(prefix)) errors.push(`${rel}: id must start with "${prefix}"`);
    if (!parsed.content.trim().startsWith("# ")) errors.push(`${rel}: body must start with an H1 heading`);

    for (const match of parsed.content.matchAll(CODE_PATH)) {
      if (!fs.existsSync(path.join(ROOT, match[1]))) errors.push(`${rel}: mentions missing path ${match[1]}`);
    }
    docs.push({ file: rel, data: result.data, body: parsed.content });
  }

  const ids = new Map<string, string>();
  for (const doc of docs) {
    const existing = ids.get(doc.data.id);
    if (existing) errors.push(`${doc.file}: duplicate id "${doc.data.id}" (also in ${existing})`);
    ids.set(doc.data.id, doc.file);
  }
  for (const doc of docs) {
    for (const rel of doc.data.related) {
      if (!ids.has(rel)) errors.push(`${doc.file}: related id "${rel}" does not exist`);
    }
    if (doc.data.audience === "customer" && /src\/|`[a-z_]+_cents`|requireAdmin/.test(doc.body)) {
      errors.push(`${doc.file}: customer article mentions internal code or fields`);
    }
  }
  return { docs, errors };
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename)) {
  const { docs, errors } = checkKb();
  if (errors.length > 0) {
    console.error(`Knowledge base check failed (${errors.length}):\n- ${errors.join("\n- ")}`);
    process.exit(1);
  }
  const byAudience = docs.reduce<Record<string, number>>((acc, d) => {
    acc[d.data.audience] = (acc[d.data.audience] ?? 0) + 1;
    return acc;
  }, {});
  console.log(`Knowledge base OK: ${docs.length} documents ${JSON.stringify(byAudience)}`);
}
