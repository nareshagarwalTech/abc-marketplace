"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDb } from "@/db/client";
import { toUserMessage } from "@/lib/errors";
import { formatDate } from "@/lib/money";
import { deviceLabel } from "@/server/catalog";
import { createQuote, createQuoteInput } from "@/server/quotes";
import { acceptQuote, trackTradeIn } from "@/server/trade-ins";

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

export type AcceptState = { error?: string; accepted?: boolean };

export async function acceptQuoteAction(_prev: AcceptState, formData: FormData): Promise<AcceptState> {
  const id = String(formData.get("quoteId") ?? "");
  try {
    await acceptQuote(await getDb(), id, {
      email: String(formData.get("email") ?? ""),
      payoutMethod: String(formData.get("payoutMethod") ?? "") as "bank_transfer",
    });
  } catch (error) {
    return { error: toUserMessage(error, "acceptQuoteAction") };
  }
  revalidatePath(`/quote/${id}`);
  return { accepted: true };
}

export type TrackState = {
  error?: string;
  result?: {
    device: string;
    status: string;
    steps: Array<{ label: string; at: string | null }>;
    priceCents: number;
    finalPriceCents: number | null;
    regradeReason: string | null;
    payoutMethod: string | null;
  };
};

/** POST, so the email never appears in a URL. */
export async function trackAction(_prev: TrackState, formData: FormData): Promise<TrackState> {
  const row = await trackTradeIn(
    await getDb(),
    String(formData.get("reference") ?? "").trim(),
    String(formData.get("email") ?? ""),
  );
  if (!row) return { error: "We couldn't find a trade-in with that reference and email." };
  const { quote, device } = row;
  const at = (d: Date | null) => (d ? formatDate(d) : null);
  return {
    result: {
      device: deviceLabel(device),
      status: quote.status,
      steps: [
        { label: "Accepted", at: at(quote.acceptedAt) },
        { label: "Received", at: at(quote.receivedAt) },
        { label: "Graded", at: at(quote.gradedAt) },
        { label: "Paid", at: at(quote.paidAt) },
      ],
      priceCents: quote.priceCents,
      finalPriceCents: quote.finalPriceCents,
      regradeReason: quote.regradeReason,
      payoutMethod: quote.payoutMethod,
    },
  };
}
