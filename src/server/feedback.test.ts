import { describe, expect, it, vi } from "vitest";
import { DomainError } from "@/lib/errors";
import { feedbackSchema, forwardFeedback } from "./feedback";

const valid = {
  text: "Please email me my quote so I don't lose it.",
  kind: "idea" as const,
  email: "",
  page: "/quote",
};
const config = {
  url: "https://console.example/api/feedback",
  token: "t".repeat(32),
  customerIp: "203.0.113.7",
  production: true,
};

describe("feedbackSchema", () => {
  it("accepts a sentence with a kind and the page", () => {
    expect(feedbackSchema.parse(valid)).toMatchObject({ kind: "idea", page: "/quote" });
  });

  it("rejects a one-word message and a bad email", () => {
    expect(() => feedbackSchema.parse({ ...valid, text: "bad" })).toThrow(/at least a sentence/);
    expect(() => feedbackSchema.parse({ ...valid, email: "not-an-email" })).toThrow(/valid email/);
  });

  it("replaces a page value that isn't a site path", () => {
    expect(feedbackSchema.parse({ ...valid, page: "https://evil.example" }).page).toBe("/");
  });
});

describe("forwardFeedback", () => {
  it("posts to the console with the shared key and the customer's IP, without an empty email", async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ ok: true }), { status: 200 }));
    expect(await forwardFeedback(feedbackSchema.parse(valid), config, fetchImpl)).toBe("sent");
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(config.url);
    expect((init.headers as Record<string, string>).authorization).toBe(`Bearer ${config.token}`);
    expect((init.headers as Record<string, string>)["x-customer-ip"]).toBe("203.0.113.7");
    expect(JSON.parse(String(init.body))).toEqual({ text: valid.text, kind: "idea", page: "/quote" });
  });

  it("shows the console's message for a rate limit, and a generic one for other failures", async () => {
    const limited = vi.fn(
      async () => new Response(JSON.stringify({ error: "Try again in a few minutes." }), { status: 429 }),
    );
    await expect(forwardFeedback(feedbackSchema.parse(valid), config, limited)).rejects.toThrow(
      "Try again in a few minutes.",
    );
    const broken = vi.fn(async () => new Response("{}", { status: 500 }));
    await expect(forwardFeedback(feedbackSchema.parse(valid), config, broken)).rejects.toThrow(/couldn't send/);
    const down = vi.fn(async () => {
      throw new Error("ECONNREFUSED");
    });
    await expect(forwardFeedback(feedbackSchema.parse(valid), config, down)).rejects.toBeInstanceOf(DomainError);
  });

  it("refuses in production when the console isn't configured, but accepts locally", async () => {
    await expect(forwardFeedback(feedbackSchema.parse(valid), { production: true })).rejects.toThrow(/isn't available/);
    expect(await forwardFeedback(feedbackSchema.parse(valid), { production: false })).toBe("logged");
  });
});
