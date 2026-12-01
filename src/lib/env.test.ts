import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

// getEnv() caches and reads NODE_ENV at import time, so each test imports a fresh copy. Production mode is used
// because that is where empty values are NOT stripped before validation (see src/lib/env.ts).
async function loadGetEnv(helpChatUrl: string | undefined) {
  vi.resetModules();
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("ABC_ALLOW_DEV_SECRETS", "");
  vi.stubEnv("ADMIN_PASSCODE", "test-passcode-123");
  vi.stubEnv("SESSION_SECRET", "test-session-secret-at-least-32-characters");
  if (helpChatUrl === undefined) vi.stubEnv("HELP_CHAT_URL", undefined);
  else vi.stubEnv("HELP_CHAT_URL", helpChatUrl);
  return (await import("./env")).getEnv;
}

describe("HELP_CHAT_URL", () => {
  beforeEach(() => vi.unstubAllEnvs());
  afterEach(() => vi.unstubAllEnvs());

  test("AC3: unset means no help chat URL", async () => {
    const getEnv = await loadGetEnv(undefined);
    expect(getEnv().HELP_CHAT_URL).toBeUndefined();
  });

  test("AC3: empty string is treated as unset, not as an error", async () => {
    const getEnv = await loadGetEnv("");
    expect(getEnv().HELP_CHAT_URL).toBeUndefined();
  });

  test("AC1: a valid https URL is returned as given", async () => {
    const getEnv = await loadGetEnv("https://help.example.com/chat");
    expect(getEnv().HELP_CHAT_URL).toBe("https://help.example.com/chat");
  });

  test("AC1: a valid http URL is accepted (local and test environments)", async () => {
    const getEnv = await loadGetEnv("http://localhost:4000/chat");
    expect(getEnv().HELP_CHAT_URL).toBe("http://localhost:4000/chat");
  });

  test("AC4: a string that is not a URL fails validation with the existing error format", async () => {
    const getEnv = await loadGetEnv("not a url");
    expect(() => getEnv()).toThrow(/^Invalid environment: HELP_CHAT_URL: /);
  });

  test("AC4: a non-http(s) URL such as javascript: fails validation", async () => {
    const getEnv = await loadGetEnv("javascript:alert(1)");
    expect(() => getEnv()).toThrow(/^Invalid environment: HELP_CHAT_URL: /);
  });
});
