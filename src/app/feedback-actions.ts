"use server";

import { headers } from "next/headers";
import { getEnv } from "@/lib/env";
import { toUserMessage } from "@/lib/errors";
import { feedbackSchema, forwardFeedback } from "@/server/feedback";

export type FeedbackFormState = { error?: string; sent?: boolean };

/** Public: any visitor may send feedback. Validated here, screened and rate limited by the console. */
export async function sendFeedbackAction(_prev: FeedbackFormState, formData: FormData): Promise<FeedbackFormState> {
  try {
    const input = feedbackSchema.parse({
      text: formData.get("text"),
      kind: formData.get("kind") ?? undefined,
      email: formData.get("email") ?? "",
      page: formData.get("page"),
    });
    const env = getEnv();
    const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim();
    await forwardFeedback(input, {
      url: new URL("/api/feedback", env.CONSOLE_URL).toString(),
      token: env.FEEDBACK_TOKEN,
      customerIp: ip,
      production: process.env.NODE_ENV === "production" && process.env.ABC_ALLOW_DEV_SECRETS !== "1",
    });
    return { sent: true };
  } catch (error) {
    return { error: toUserMessage(error, "feedback") };
  }
}
