import { z } from "zod";

const isProduction = process.env.NODE_ENV === "production" && process.env.ABC_ALLOW_DEV_SECRETS !== "1";

const schema = z.object({
  /** Neon/Postgres connection string. When unset the app uses an embedded PGlite database. */
  DATABASE_URL: z.url().optional(),
  /** Directory for the embedded database. Unset = in-memory (fresh on every start). */
  PGLITE_DIR: z.string().min(1).optional(),
  /**
   * Where the customer help chat lives (differs per environment). Optional: when unset or empty the Help link is
   * hidden. Only http(s) is allowed so a bad value can never become a `javascript:` link.
   * See kb/features/help-link.md.
   */
  HELP_CHAT_URL: z.preprocess(
    (value) => (value === "" ? undefined : value),
    z.url({ protocol: /^https?$/, error: "HELP_CHAT_URL must be a valid http(s) URL" }).optional(),
  ),
  ADMIN_PASSCODE: z.string().min(8, "ADMIN_PASSCODE must be at least 8 characters"),
  SESSION_SECRET: z.string().min(32, "SESSION_SECRET must be at least 32 characters"),
  /** The Citizen Development console: "Request a change", the help chat and the "What's new" feed. Not a secret. */
  CONSOLE_URL: z.url().default("https://citizen-dev-agent.vercel.app"),
});

export type Env = z.infer<typeof schema>;

const DEV_DEFAULTS = {
  ADMIN_PASSCODE: "admin-dev-passcode",
  SESSION_SECRET: "dev-only-session-secret-change-me-0000",
} as const;

let cached: Env | undefined;

/** Validated environment. Read lazily so `next build` does not need runtime secrets. */
export function getEnv(): Env {
  if (cached) return cached;
  const source = isProduction ? process.env : { ...DEV_DEFAULTS, ...stripEmpty(process.env) };
  const parsed = schema.safeParse(source);
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ");
    throw new Error(`Invalid environment: ${issues}`);
  }
  cached = parsed.data;
  return cached;
}

function stripEmpty(env: NodeJS.ProcessEnv): Record<string, string> {
  return Object.fromEntries(Object.entries(env).filter(([, v]) => v !== undefined && v !== "")) as Record<
    string,
    string
  >;
}
