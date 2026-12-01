"use server";

import { redirect } from "next/navigation";
import { getDb } from "@/db/client";
import { toUserMessage } from "@/lib/errors";
import { createQuote, createQuoteInput } from "@/server/quotes";

export type QuoteFormState = { error?: string };

export async function createQuoteAction(_prev: QuoteFormState, formData: FormData): Promise<QuoteFormState> {
  const parsed = createQuoteInput.safeParse({
    deviceId: formData.get("deviceId") || undefined,
    grade: formData.get("grade") || undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Please check your input." };

  let quoteId: string;
  try {
    quoteId = (await createQuote(await getDb(), parsed.data)).id;
  } catch (error) {
    return { error: toUserMessage(error, "createQuoteAction") };
  }
  redirect(`/quote/${quoteId}`);
}
