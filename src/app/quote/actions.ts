"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDb } from "@/db/client";
import { DomainError, toUserMessage } from "@/lib/errors";
import { formatDate } from "@/lib/money";
import { deviceLabel } from "@/server/catalog";
import { createQuote, createQuoteInput } from "@/server/quotes";
import { acceptQuote, trackTradeIn } from "@/server/trade-ins";

/** `promoError` belongs to the promo field; `promoCode` echoes what the customer typed so it is kept on error. */
export type QuoteFormState = { error?: string; promoError?: string; promoCode?: string };

export async function createQuoteAction(_prev: QuoteFormState, formData: FormData): Promise<QuoteFormState> {
  const promoValue = formData.get("promoCode");
  const promoCode = typeof promoValue === "string" ? promoValue : "";
  const parsed = createQuoteInput.safeParse({
    deviceId: formData.get("deviceId") || undefined,
    grade: formData.get("grade") || undefined,
    promoCode,
  });
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    if (issue?.path[0] === "promoCode") return { promoError: issue.message, promoCode };
    return { error: issue?.message ?? "Please check your input.", promoCode };
  }

  let quoteId: string;
  try {
    quoteId = (await createQuote(await getDb(), parsed.data)).id;
  } catch (error) {
    if (error instanceof DomainError && error.code === "PROMO_CODE_INVALID") {
      return { promoError: error.message, promoCode };
    }
    return { error: toUserMessage(error, "createQuoteAction"), promoCode };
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
