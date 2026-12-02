import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.E2E_PORT ?? 3200);
const UNSET_PORT = Number(process.env.E2E_UNSET_PORT ?? 3201); // second server without HELP_CHAT_URL
const externalBaseUrl = process.env.E2E_BASE_URL; // e.g. a Vercel preview URL in CI

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: externalBaseUrl ?? `http://localhost:${PORT}`,
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: externalBaseUrl
    ? undefined
    : [
        {
          // Production server with an in-memory database: every run starts from the same seed.
          command: `npm run start -- -p ${PORT}`,
          url: `http://localhost:${PORT}/api/health`,
          reuseExistingServer: !process.env.CI,
          timeout: 60_000,
          env: {
            ABC_ALLOW_DEV_SECRETS: "1",
            ABC_INSECURE_COOKIES: "1",
            HELP_CHAT_URL: "https://help.example.test/chat",
            // Unreachable on purpose: the app must work when the Citizen Development console is down.
            CONSOLE_URL: "http://127.0.0.1:9",
          },
        },
        {
          // Same app with HELP_CHAT_URL empty, to prove the Help link is hidden when it is not configured.
          command: `npm run start -- -p ${UNSET_PORT}`,
          url: `http://localhost:${UNSET_PORT}/api/health`,
          reuseExistingServer: !process.env.CI,
          timeout: 60_000,
          env: {
            ABC_ALLOW_DEV_SECRETS: "1",
            ABC_INSECURE_COOKIES: "1",
            HELP_CHAT_URL: "",
            CONSOLE_URL: "http://127.0.0.1:9",
          },
        },
      ],
});
