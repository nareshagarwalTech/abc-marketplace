import { z } from "zod";

const isProduction = process.env.NODE_ENV === "production" && process.env.ABC_ALLOW_DEV_SECRETS !== "1";

const schema = z.object({
  /** Neon/Postgres connection string. When unset the app uses an embedded PGlite database. */
  DATABASE_URL: z.url().optional(),
  /** Directory for the embedded database. Unset = in-memory (fresh on every start). */
  PGLITE_DIR: z.string().min(1).optional(),
  ADMIN_PASSCODE: z.string().min(8, "ADMIN_PASSCODE must be at least 8 characters"),
  SESSION_SECRET: z.string().min(32, "SESSION_SECRET must be at least 32 characters"),
  /** The Citizen Development console: "Request a change", the "What's new" feed and customer feedback. Not a secret. */
  CONSOLE_URL: z.url().default("https://citizen-dev-agent.vercel.app"),
  /**
   * Shared key the console checks on every feedback post (CONSOLE_URL + /api/feedback). Server-only, never sent to
   * browsers. Unset: feedback isn't forwarded (outside production it is accepted and logged; in production it fails).
   */
  FEEDBACK_TOKEN: z.preprocess(
    (v) => (v ? v : undefined),
    z.string().min(24, "FEEDBACK_TOKEN must be at least 24 characters").optional(),
  ),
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
