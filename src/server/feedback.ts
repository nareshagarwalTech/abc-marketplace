import { z } from "zod";
import { DomainError } from "@/lib/errors";

/**
 * Customer feedback from the "Send feedback" button. The marketplace only validates and forwards it to the delivery
 * console, server to server with a shared key; the console screens it, stores it and groups it for the product owner.
 * See kb/features/feedback-button.md.
 */
export const feedbackSchema = z.object({
  text: z
    .string()
    .trim()
    .min(10, { error: "Please write at least a sentence." })
    .max(2_000, { error: "Please keep it under 2,000 characters." }),
  kind: z.enum(["idea", "problem", "other"], { error: "Choose what kind of feedback this is." }),
  email: z.union([z.literal(""), z.email({ error: "Enter a valid email, or leave it empty." })]).optional(),
  page: z
    .string()
    .max(200)
    .regex(/^\/[A-Za-z0-9/_-]*$/)
    .catch("/"),
});
export type FeedbackInput = z.infer<typeof feedbackSchema>;

export type ForwardConfig = { url?: string; token?: string; customerIp?: string; production: boolean };

/** Sends validated feedback to the console. Throws DomainError with a customer-safe message when it can't. */
export async function forwardFeedback(
  input: FeedbackInput,
  config: ForwardConfig,
  fetchImpl: typeof fetch = fetch,
): Promise<"sent" | "logged"> {
  if (!config.url || !config.token) {
    if (config.production)
      throw new DomainError("FEEDBACK_OFF", "Feedback isn't available right now. Please try again later.");
    // Local runs and e2e without a console: accept it so the form can be exercised, and say so in the log.
    console.info(
      JSON.stringify({
        level: "info",
        context: "feedback",
        message: "not forwarded: no console configured",
        page: input.page,
      }),
    );
    return "logged";
  }
  let res: Response;
  try {
    res = await fetchImpl(config.url, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${config.token}`,
        ...(config.customerIp ? { "x-customer-ip": config.customerIp } : {}),
      },
      body: JSON.stringify({ text: input.text, kind: input.kind, page: input.page, email: input.email || undefined }),
      signal: AbortSignal.timeout(8_000),
    });
  } catch {
    throw new DomainError("FEEDBACK_UNREACHABLE", "We couldn't send your feedback just now. Please try again.");
  }
  if (res.ok) return "sent";
  const body = (await res.json().catch(() => ({}))) as { error?: string };
  // 400 and 429 messages are written for customers by the console; anything else gets a generic message.
  if ((res.status === 400 || res.status === 429) && body.error) throw new DomainError("FEEDBACK_REJECTED", body.error);
  throw new DomainError("FEEDBACK_FAILED", "We couldn't send your feedback just now. Please try again.");
}
