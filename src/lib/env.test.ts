import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

// getEnv() caches and reads NODE_ENV at import time, so each test imports a fresh copy. Production mode is used
// because that is where dev defaults are not filled in (see src/lib/env.ts).
async function loadGetEnv(vars: Record<string, string | undefined>) {
  vi.resetModules();
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("ABC_ALLOW_DEV_SECRETS", "");
  vi.stubEnv("ADMIN_PASSCODE", "test-passcode-123");
  vi.stubEnv("SESSION_SECRET", "test-session-secret-at-least-32-characters");
  for (const [k, v] of Object.entries(vars)) vi.stubEnv(k, v);
  return (await import("./env")).getEnv;
}

describe("console settings", () => {
  beforeEach(() => vi.unstubAllEnvs());
  afterEach(() => vi.unstubAllEnvs());

  test("CONSOLE_URL defaults to the deployed console", async () => {
    const getEnv = await loadGetEnv({ CONSOLE_URL: undefined });
    expect(getEnv().CONSOLE_URL).toBe("https://citizen-dev-agent.vercel.app");
  });

  test("FEEDBACK_TOKEN: unset or empty means feedback is not forwarded", async () => {
    expect((await loadGetEnv({ FEEDBACK_TOKEN: undefined }))().FEEDBACK_TOKEN).toBeUndefined();
    expect((await loadGetEnv({ FEEDBACK_TOKEN: "" }))().FEEDBACK_TOKEN).toBeUndefined();
  });

  test("FEEDBACK_TOKEN: a long enough key is returned as given", async () => {
    const getEnv = await loadGetEnv({ FEEDBACK_TOKEN: "a-shared-key-of-at-least-24-chars" });
    expect(getEnv().FEEDBACK_TOKEN).toBe("a-shared-key-of-at-least-24-chars");
  });

  test("FEEDBACK_TOKEN: a short key fails validation with the existing error format", async () => {
    const getEnv = await loadGetEnv({ FEEDBACK_TOKEN: "short" });
    expect(() => getEnv()).toThrow(/^Invalid environment: FEEDBACK_TOKEN: /);
  });
});
